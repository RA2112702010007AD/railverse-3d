import {
  createBookingSchema,
  type AuditLogDTO,
  type BerthDTO,
  type BookingDTO,
  type CancellationDTO,
  type CreateBookingProviderRequest,
  type PaymentIntentDTO,
  type RailwayProvider,
} from '@railverse/shared';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../../errors/AppError.js';
import {
  buildBookingPayloadHash,
  DEFAULT_BOOKING_TTL_SECONDS,
  passengerFingerprint,
  type BookingExecutionContext,
  type BookingRepository,
  type CreateBookingTransactionResult,
} from './booking.types.js';

/**
 * Provider-independent transactional booking engine implementing the 9-step simulated booking workflow:
 * 1. Receive journey -> 2. Validate journey -> 3. Validate class -> 4. Validate passengers ->
 * 5. Check demo inventory under lock -> 6. Allocate simulated berth -> 7. Calculate demo fare ->
 * 8. Create atomic booking + audit logs -> 9. Return unique demo booking reference (RV-DEMO-*).
 */
export class BookingEngineService {
  constructor(
    private readonly railwayProvider: RailwayProvider,
    private readonly repository: BookingRepository
  ) {}

  private assertValidCalendarDate(dateStr: string): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw new BadRequestError(`Invalid departure date format: ${dateStr}`);
    }
    const parsed = new Date(`${dateStr}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dateStr) {
      throw new BadRequestError(`Invalid calendar date: ${dateStr}`);
    }
  }

  public async initiateAndCreateBooking(
    rawInput: CreateBookingProviderRequest,
    ctx: BookingExecutionContext = {}
  ): Promise<CreateBookingTransactionResult> {
    // 1. Receive & schema-validate booking input
    const parsed = createBookingSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError('Invalid booking payload', parsed.error.flatten().fieldErrors);
    }

    const request: CreateBookingProviderRequest = {
      ...parsed.data,
      userId: rawInput.userId,
    };

    // 2. Validate the selected journey (train, date, optional origin/destination stop order)
    this.assertValidCalendarDate(request.departureDate);
    const train = await this.railwayProvider.getTrainDetails(request.trainNumber);
    if (!train) {
      throw new NotFoundError(`Train ${request.trainNumber}`);
    }

    if (request.originCode || request.destinationCode) {
      const stops = await this.railwayProvider.getRouteStops(request.trainNumber);
      const fromCode = (request.originCode ?? train.originCode).toUpperCase();
      const toCode = (request.destinationCode ?? train.destinationCode).toUpperCase();
      const fromStop = stops.find((s) => s.stationCode.toUpperCase() === fromCode);
      const toStop = stops.find((s) => s.stationCode.toUpperCase() === toCode);
      if (!fromStop || !toStop || fromStop.sequence >= toStop.sequence) {
        throw new BadRequestError(
          `Invalid journey segment ${fromCode} -> ${toCode} for train ${request.trainNumber}`
        );
      }
    }

    // 3. Validate the selected class & coach
    const coach = train.coaches.find(
      (c) => c.coachNumber.toUpperCase() === request.coachNumber.toUpperCase()
    );
    if (!coach) {
      throw new NotFoundError(`Coach ${request.coachNumber} on train ${request.trainNumber}`);
    }
    if (request.classCode && coach.classCode !== request.classCode) {
      throw new BadRequestError(
        `Coach ${coach.coachNumber} belongs to class ${coach.classCode}, not ${request.classCode}`
      );
    }

    // 4. Validate passenger details & duplicate passenger entries inside the same request
    if (request.passengers.length === 0) {
      throw new ValidationError('At least one passenger is required');
    }
    const inRequestSet = new Set<string>();
    for (const p of request.passengers) {
      const fp = passengerFingerprint(p);
      if (inRequestSet.has(fp)) {
        throw new ConflictError(`Duplicate passenger '${p.fullName}' in booking request`);
      }
      inRequestSet.add(fp);
    }

    // 7. Calculate demo fare from active RailwayProvider rules (validated cleanly before commit)
    const unitCount = request.passengers.length;
    const fare = await this.railwayProvider.calculateFare(
      request.trainNumber,
      coach.classCode,
      unitCount
    );

    const ttlSeconds = request.expiresInSeconds ?? DEFAULT_BOOKING_TTL_SECONDS;
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
    const payloadHash = buildBookingPayloadHash(request);

    // 5, 6, 8, 9. Check inventory under lock, allocate simulated berths, persist Booking + AuditLog
    return this.repository.createBookingAtomic(
      {
        request,
        payloadHash,
        train,
        coach,
        fare,
        expiresAt,
        ctx,
      },
      (availableSeats: BerthDTO[]) => {
        if (availableSeats.length < unitCount) {
          throw new ConflictError(
            `Not enough demo inventory in coach ${coach.coachNumber}: requested ${unitCount}, available ${availableSeats.length}`
          );
        }

        // If explicit berthCodes were requested (e.g. from a pre-held seat lock test), allocate those
        if (request.berthCodes && request.berthCodes.length > 0) {
          if (request.berthCodes.length !== unitCount) {
            throw new BadRequestError(
              `berthCodes count (${request.berthCodes.length}) must match passenger count (${unitCount})`
            );
          }
          const selected: BerthDTO[] = [];
          for (const requestedCode of request.berthCodes) {
            const match = availableSeats.find(
              (s) =>
                s.code.toUpperCase() === requestedCode.toUpperCase() &&
                !selected.some((picked) => picked.id === s.id)
            );
            if (!match) {
              throw new ConflictError(
                `Requested berth ${requestedCode} is unavailable in coach ${coach.coachNumber}`
              );
            }
            selected.push(match);
          }
          return selected;
        }

        // Otherwise honor 3D berth preference through independent simulated backend allocation
        const preferredCode = request.preferredBerthCode;
        const primaryPref = request.passengers[0]?.berthPreference;
        const allocated: BerthDTO[] = [];

        for (let i = 0; i < unitCount; i += 1) {
          const targetPref = request.passengers[i]?.berthPreference ?? primaryPref;
          const pool = availableSeats.filter((b) => !allocated.some((a) => a.id === b.id));
          const matchingDifferent = pool.find(
            (b) => b.position === targetPref && b.code !== preferredCode
          );
          const matchingAny = pool.find((b) => b.position === targetPref);
          const chosen = matchingDifferent ?? matchingAny ?? pool[0];
          if (!chosen) {
            throw new ConflictError(`No simulated berths available in coach ${coach.coachNumber}`);
          }
          allocated.push(chosen);
        }

        return allocated;
      }
    );
  }

  public async confirmBooking(
    bookingId: string,
    payment: PaymentIntentDTO,
    ctx: BookingExecutionContext = {}
  ): Promise<BookingDTO> {
    return this.repository.confirmBookingAtomic(bookingId, payment, ctx);
  }

  public async failBooking(
    bookingId: string,
    reason: string,
    ctx: BookingExecutionContext = {},
    payment?: PaymentIntentDTO
  ): Promise<BookingDTO> {
    return this.repository.failBookingAtomic(bookingId, reason, ctx, payment);
  }

  public async cancelBooking(
    bookingId: string,
    reason: string,
    ctx: BookingExecutionContext = {}
  ): Promise<CancellationDTO> {
    return this.repository.cancelBookingAtomic(bookingId, reason, ctx);
  }

  public async expireStaleBookings(now?: Date): Promise<string[]> {
    return this.repository.expireStaleBookings(now);
  }

  public async getBookingById(bookingId: string): Promise<BookingDTO | null> {
    return this.repository.getBookingById(bookingId);
  }

  public async getBookingByReference(reference: string): Promise<BookingDTO | null> {
    return this.repository.getBookingByReference(reference);
  }

  public async listBookingsByUser(userId: string): Promise<BookingDTO[]> {
    return this.repository.listBookingsByUser(userId);
  }

  public async listAllBookings(): Promise<BookingDTO[]> {
    return this.repository.listAllBookings();
  }

  public async getAuditLogsForBooking(bookingId: string): Promise<AuditLogDTO[]> {
    return this.repository.getAuditLogsForBooking(bookingId);
  }

  public async listRecentAuditLogs(limit = 50): Promise<AuditLogDTO[]> {
    return this.repository.listRecentAuditLogs(limit);
  }

  public async recordAudit(entry: Omit<AuditLogDTO, 'id' | 'createdAt'>): Promise<void> {
    if (this.repository.recordAudit) {
      await this.repository.recordAudit(entry);
    }
  }

  public async getAvailabilitySnapshot(
    trainNumber: string,
    coachNumber: string,
    departureDate: string
  ) {
    return this.repository.getAvailabilitySnapshot?.(trainNumber, coachNumber, departureDate) ?? null;
  }
}
