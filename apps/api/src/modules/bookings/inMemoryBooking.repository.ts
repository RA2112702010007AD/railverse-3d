import crypto from 'node:crypto';
import type {
  AuditLogDTO,
  BerthDTO,
  BookingDTO,
  CancellationDTO,
  PaymentIntentDTO,
  RailwayProvider,
} from '@railverse/shared';
import { ConflictError, NotFoundError } from '../../errors/AppError.js';
import {
  ACTIVE_RESERVATION_STATUSES,
  DEMO_ALLOCATION_NOTE,
  DEMO_DOCUMENT_NOTICE,
  generateDemoBookingReference,
  passengerFingerprint,
  type BookingExecutionContext,
  type BookingRepository,
  type CreateBookingTransactionPayload,
  type CreateBookingTransactionResult,
} from './booking.types.js';

interface StoredRecord {
  booking: BookingDTO;
  payloadHash?: string;
  paidAmountInr: number;
}

/**
 * Serialized in-memory transactional repository honoring per-(train, date, coach) mutex locks,
 * idempotency keys, duplicate passenger prevention, expiration cleanup, and audit trail logging.
 */
export class InMemoryTransactionalBookingRepository implements BookingRepository {
  private readonly bookings = new Map<string, StoredRecord>();
  private readonly idempotencyIndex = new Map<string, { bookingId: string; payloadHash: string }>();
  private readonly auditLogs: AuditLogDTO[] = [];
  private readonly lockQueues = new Map<string, Promise<unknown>>();
  private readonly lockedCounts = new Map<string, number>();

  constructor(private readonly provider: RailwayProvider) {}

  private async withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const previous = this.lockQueues.get(key) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    const chained = previous.then(() => current);
    this.lockQueues.set(key, chained);

    await previous;
    try {
      return await fn();
    } finally {
      release();
      if (this.lockQueues.get(key) === chained) {
        this.lockQueues.delete(key);
      }
    }
  }

  private appendAudit(entry: Omit<AuditLogDTO, 'id' | 'createdAt'>): AuditLogDTO {
    const log: AuditLogDTO = {
      ...entry,
      id: `aud-${crypto.randomBytes(6).toString('hex')}`,
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.push(log);
    return log;
  }

  private async releaseAllocatedSeats(booking: BookingDTO): Promise<void> {
    const coach = await this.provider.getCoachAvailability(
      booking.trainNumber,
      booking.coachNumber
    );
    if (!coach) return;

    for (const code of booking.berthCodes) {
      const berth = coach.berths.find((b) => b.code.toUpperCase() === code.toUpperCase());
      if (berth) {
        berth.status = 'AVAILABLE';
      }
    }
    coach.availableUnits = coach.berths.filter((b) => b.status === 'AVAILABLE').length;

    const lockKey = `${booking.trainNumber}:${booking.departureDate}:${booking.coachNumber}`;
    const currentLocked = this.lockedCounts.get(lockKey) ?? 0;
    this.lockedCounts.set(lockKey, Math.max(0, currentLocked - booking.berthCodes.length));
  }

  public async expireStaleBookings(now: Date = new Date()): Promise<string[]> {
    const expiredIds: string[] = [];
    const nowMs = now.getTime();

    for (const record of this.bookings.values()) {
      const { booking } = record;
      if (
        (booking.status === 'INITIATED' || booking.status === 'PENDING_PAYMENT') &&
        booking.expiresAt &&
        new Date(booking.expiresAt).getTime() <= nowMs
      ) {
        const prevStatus = booking.status;
        await this.releaseAllocatedSeats(booking);
        booking.status = 'FAILED';
        booking.failedAt = now.toISOString();
        expiredIds.push(booking.id);

        this.appendAudit({
          entityType: 'Booking',
          entityId: booking.id,
          bookingId: booking.id,
          actorId: 'system-expirer',
          action: 'BOOKING_EXPIRED',
          previousState: prevStatus,
          nextState: 'FAILED',
          metadata: {
            reason: 'Payment window expired; locked inventory released',
            releasedSeats: booking.berthCodes,
          },
        });
      }
    }

    return expiredIds;
  }

  public async createBookingAtomic(
    payload: CreateBookingTransactionPayload,
    allocateFn: (availableSeats: BerthDTO[]) => BerthDTO[]
  ): Promise<CreateBookingTransactionResult> {
    const { request, payloadHash, train, coach, fare, expiresAt, ctx } = payload;
    const lockKey = `${train.trainNumber}:${request.departureDate}`;
    const inventoryKey = `${train.trainNumber}:${request.departureDate}:${coach.coachNumber}`;

    return this.withLock(lockKey, async () => {
      // Step A: Sweep expired unpaid holds before checking inventory
      await this.expireStaleBookings(new Date());

      // Step B: Idempotency check (after acquiring exclusive lock so concurrent duplicate requests replay cleanly)
      if (request.idempotencyKey) {
        const existingKey = this.idempotencyIndex.get(request.idempotencyKey);
        if (existingKey) {
          if (existingKey.payloadHash !== payloadHash) {
            throw new ConflictError(
              'Idempotency key has already been used for a different booking payload'
            );
          }
          const existingRecord = this.bookings.get(existingKey.bookingId);
          if (existingRecord) {
            return {
              booking: { ...existingRecord.booking },
              idempotentReplay: true,
            };
          }
        }
      }

      // Step C: Duplicate passenger reservation prevention on the same journey (train + departureDate)
      const incomingFingerprints = request.passengers.map(passengerFingerprint);
      for (const record of this.bookings.values()) {
        const existing = record.booking;
        if (
          existing.trainNumber === train.trainNumber &&
          existing.departureDate === request.departureDate &&
          ACTIVE_RESERVATION_STATUSES.has(existing.status)
        ) {
          const existingSet = new Set(existing.passengers.map(passengerFingerprint));
          const dup = incomingFingerprints.find((fp) => existingSet.has(fp));
          if (dup) {
            throw new ConflictError(
              `Duplicate reservation detected: passenger (${dup.split('|')[0]}) already holds active reference ${existing.bookingReference} on train ${train.trainNumber} (${request.departureDate})`
            );
          }
        }
      }

      // Step D: Re-fetch live coach inventory under lock and allocate simulated berths
      const liveCoach = await this.provider.getCoachAvailability(
        train.trainNumber,
        coach.coachNumber
      );
      if (!liveCoach) {
        throw new NotFoundError(`Coach ${coach.coachNumber}`);
      }

      const availableSeats = liveCoach.berths.filter((b) => b.status === 'AVAILABLE');
      const allocatedBerths = allocateFn(availableSeats);

      for (const berth of allocatedBerths) {
        berth.status = 'DEMO_RESERVED';
      }
      liveCoach.availableUnits = liveCoach.berths.filter((b) => b.status === 'AVAILABLE').length;
      const currentLocked = this.lockedCounts.get(inventoryKey) ?? 0;
      this.lockedCounts.set(inventoryKey, currentLocked + allocatedBerths.length);

      const bookingRef = generateDemoBookingReference();
      const id = `bkg-${crypto.randomUUID().slice(0, 8)}`;

      const booking: BookingDTO = {
        id,
        bookingReference: bookingRef,
        pnr: bookingRef,
        isDemoBooking: true,
        documentNotice: DEMO_DOCUMENT_NOTICE,
        userId: request.userId,
        trainNumber: train.trainNumber,
        trainName: train.name,
        journeyName: train.journeyName,
        originCode: train.originCode,
        originName: train.originName,
        destinationCode: train.destinationCode,
        destinationName: train.destinationName,
        departureDate: request.departureDate,
        boardingTime: train.departureTime,
        platform: train.boardingPlatform,
        coachNumber: liveCoach.coachNumber,
        classCode: liveCoach.classCode,
        className: liveCoach.className,
        berthCodes: allocatedBerths.map((b) => b.code),
        preferredBerthCode: request.preferredBerthCode ?? request.berthCodes?.[0],
        allocationNote: DEMO_ALLOCATION_NOTE,
        idempotencyKey: request.idempotencyKey,
        passengers: request.passengers,
        fare,
        status: 'PENDING_PAYMENT',
        expiresAt: expiresAt.toISOString(),
        createdAt: new Date().toISOString(),
      };

      this.bookings.set(booking.id, { booking, payloadHash, paidAmountInr: 0 });
      if (request.idempotencyKey) {
        this.idempotencyIndex.set(request.idempotencyKey, {
          bookingId: booking.id,
          payloadHash,
        });
      }

      this.appendAudit({
        entityType: 'Booking',
        entityId: booking.id,
        bookingId: booking.id,
        actorId: ctx.actorId ?? request.userId,
        requestId: ctx.requestId,
        action: 'BOOKING_INITIATED',
        nextState: 'INITIATED',
        metadata: {
          bookingReference: booking.bookingReference,
          trainNumber: booking.trainNumber,
          departureDate: booking.departureDate,
          coachNumber: booking.coachNumber,
        },
      });

      this.appendAudit({
        entityType: 'Booking',
        entityId: booking.id,
        bookingId: booking.id,
        actorId: ctx.actorId ?? request.userId,
        requestId: ctx.requestId,
        action: 'BOOKING_PENDING_PAYMENT',
        previousState: 'INITIATED',
        nextState: 'PENDING_PAYMENT',
        metadata: {
          allocatedBerths: booking.berthCodes,
          totalFareInr: booking.fare.totalFareInr,
          expiresAt: booking.expiresAt,
        },
      });

      return { booking: { ...booking }, idempotentReplay: false };
    });
  }

  public async confirmBookingAtomic(
    bookingId: string,
    payment: PaymentIntentDTO,
    ctx: BookingExecutionContext
  ): Promise<BookingDTO> {
    const existing = this.bookings.get(bookingId);
    if (!existing) throw new NotFoundError(`Booking ${bookingId}`);
    const lockKey = `${existing.booking.trainNumber}:${existing.booking.departureDate}`;
    const inventoryKey = `${existing.booking.trainNumber}:${existing.booking.departureDate}:${existing.booking.coachNumber}`;

    return this.withLock(lockKey, async () => {
      await this.expireStaleBookings(new Date());
      const record = this.bookings.get(bookingId);
      if (!record) throw new NotFoundError(`Booking ${bookingId}`);
      const { booking } = record;

      if (booking.status === 'CONFIRMED') {
        return { ...booking };
      }
      if (booking.status === 'FAILED') {
        throw new ConflictError(
          `Booking ${booking.bookingReference} expired or failed; please create a new booking`
        );
      }
      if (booking.status === 'CANCELLED' || booking.status === 'REFUNDED') {
        throw new ConflictError(`Booking ${booking.bookingReference} is ${booking.status}`);
      }

      const prevStatus = booking.status;
      booking.status = 'CONFIRMED';
      booking.confirmedAt = new Date().toISOString();
      record.paidAmountInr = payment.amountInr;

      const currentLocked = this.lockedCounts.get(inventoryKey) ?? 0;
      this.lockedCounts.set(inventoryKey, Math.max(0, currentLocked - booking.berthCodes.length));

      this.appendAudit({
        entityType: 'Booking',
        entityId: booking.id,
        bookingId: booking.id,
        actorId: ctx.actorId ?? booking.userId,
        requestId: ctx.requestId,
        action: 'BOOKING_CONFIRMED',
        previousState: prevStatus,
        nextState: 'CONFIRMED',
        metadata: {
          paymentIntentId: payment.id,
          providerRef: payment.providerRef,
          amountInr: payment.amountInr,
          method: payment.method,
        },
      });

      return { ...booking };
    });
  }

  public async failBookingAtomic(
    bookingId: string,
    reason: string,
    ctx: BookingExecutionContext,
    payment?: PaymentIntentDTO
  ): Promise<BookingDTO> {
    const existing = this.bookings.get(bookingId);
    if (!existing) throw new NotFoundError(`Booking ${bookingId}`);
    const lockKey = `${existing.booking.trainNumber}:${existing.booking.departureDate}`;
    const inventoryKey = `${existing.booking.trainNumber}:${existing.booking.departureDate}:${existing.booking.coachNumber}`;

    return this.withLock(lockKey, async () => {
      const record = this.bookings.get(bookingId);
      if (!record) throw new NotFoundError(`Booking ${bookingId}`);
      const { booking } = record;

      if (booking.status === 'FAILED') return { ...booking };
      if (booking.status === 'CONFIRMED' || booking.status === 'CANCELLED' || booking.status === 'REFUNDED') {
        throw new ConflictError(`Cannot mark booking in status ${booking.status} as FAILED`);
      }

      const prevStatus = booking.status;
      await this.releaseAllocatedSeats(booking);
      booking.status = 'FAILED';
      booking.failedAt = new Date().toISOString();

      this.appendAudit({
        entityType: 'Booking',
        entityId: booking.id,
        bookingId: booking.id,
        actorId: ctx.actorId ?? booking.userId,
        requestId: ctx.requestId,
        action: 'BOOKING_FAILED',
        previousState: prevStatus,
        nextState: 'FAILED',
        metadata: {
          reason,
          paymentIntentId: payment?.id,
          releasedSeats: booking.berthCodes,
        },
      });

      return { ...booking };
    });
  }

  public async cancelBookingAtomic(
    bookingId: string,
    reason: string,
    ctx: BookingExecutionContext
  ): Promise<CancellationDTO> {
    const existing = this.bookings.get(bookingId);
    if (!existing) throw new NotFoundError(`Booking ${bookingId}`);
    const lockKey = `${existing.booking.trainNumber}:${existing.booking.departureDate}`;
    const inventoryKey = `${existing.booking.trainNumber}:${existing.booking.departureDate}:${existing.booking.coachNumber}`;

    return this.withLock(lockKey, async () => {
      const record = this.bookings.get(bookingId);
      if (!record) throw new NotFoundError(`Booking ${bookingId}`);
      const { booking } = record;

      if (booking.status === 'CANCELLED' || booking.status === 'REFUNDED') {
        throw new ConflictError(`Booking ${booking.bookingReference} is already ${booking.status}`);
      }
      if (booking.status === 'FAILED') {
        throw new ConflictError(`Cannot cancel failed/expired booking ${booking.bookingReference}`);
      }

      const prevStatus = booking.status;
      await this.releaseAllocatedSeats(booking);

      const wasPaid = prevStatus === 'CONFIRMED' && record.paidAmountInr > 0;
      const cancellationFeeInr = wasPaid ? Math.round(booking.fare.totalFareInr * 0.1) : 0;
      const refundAmountInr = wasPaid
        ? Math.max(0, record.paidAmountInr - cancellationFeeInr)
        : 0;

      const nowIso = new Date().toISOString();
      booking.cancelledAt = nowIso;
      booking.status = 'CANCELLED';

      this.appendAudit({
        entityType: 'Booking',
        entityId: booking.id,
        bookingId: booking.id,
        actorId: ctx.actorId ?? booking.userId,
        requestId: ctx.requestId,
        action: 'BOOKING_CANCELLED',
        previousState: prevStatus,
        nextState: 'CANCELLED',
        metadata: { reason, releasedSeats: booking.berthCodes },
      });

      let finalStatus: 'CANCELLED' | 'REFUNDED' = 'CANCELLED';
      if (wasPaid) {
        booking.status = 'REFUNDED';
        booking.refundedAt = nowIso;
        finalStatus = 'REFUNDED';
        this.appendAudit({
          entityType: 'Booking',
          entityId: booking.id,
          bookingId: booking.id,
          actorId: ctx.actorId ?? booking.userId,
          requestId: ctx.requestId,
          action: 'BOOKING_REFUNDED',
          previousState: 'CANCELLED',
          nextState: 'REFUNDED',
          metadata: { refundAmountInr, cancellationFeeInr },
        });
      }

      return {
        id: `can-${crypto.randomUUID().slice(0, 8)}`,
        bookingId: booking.id,
        bookingReference: booking.bookingReference,
        pnr: booking.pnr,
        reason,
        status: finalStatus,
        refundAmountInr,
        cancellationFeeInr,
        cancelledAt: nowIso,
        refundedAt: booking.refundedAt,
      };
    });
  }

  public async getBookingById(bookingId: string): Promise<BookingDTO | null> {
    await this.expireStaleBookings(new Date());
    const rec = this.bookings.get(bookingId);
    if (!rec) return null;
    return {
      ...rec.booking,
      auditLogs: this.auditLogs.filter((l) => l.bookingId === rec.booking.id),
    };
  }

  public async getBookingByReference(reference: string): Promise<BookingDTO | null> {
    await this.expireStaleBookings(new Date());
    const target = reference.trim().toUpperCase();
    for (const rec of this.bookings.values()) {
      if (
        rec.booking.bookingReference.toUpperCase() === target ||
        rec.booking.pnr.toUpperCase() === target
      ) {
        return {
          ...rec.booking,
          auditLogs: this.auditLogs.filter((l) => l.bookingId === rec.booking.id),
        };
      }
    }
    return null;
  }

  public async listBookingsByUser(userId: string): Promise<BookingDTO[]> {
    await this.expireStaleBookings(new Date());
    return Array.from(this.bookings.values())
      .map((r) => r.booking)
      .filter((b) => b.userId === userId);
  }

  public async listAllBookings(): Promise<BookingDTO[]> {
    await this.expireStaleBookings(new Date());
    return Array.from(this.bookings.values()).map((r) => r.booking);
  }

  public async getAuditLogsForBooking(bookingId: string): Promise<AuditLogDTO[]> {
    return this.auditLogs.filter((l) => l.bookingId === bookingId);
  }

  public async listRecentAuditLogs(limit = 50): Promise<AuditLogDTO[]> {
    return this.auditLogs.slice(-limit).reverse();
  }

  public async recordAudit(
    entry: Omit<AuditLogDTO, 'id' | 'createdAt'>
  ): Promise<AuditLogDTO> {
    return this.appendAudit(entry);
  }

  public async getAvailabilitySnapshot(
    trainNumber: string,
    coachNumber: string,
    departureDate: string
  ): Promise<{ totalUnits: number; availableUnits: number; lockedUnits: number } | null> {
    await this.expireStaleBookings(new Date());
    const coach = await this.provider.getCoachAvailability(trainNumber, coachNumber);
    if (!coach) return null;
    const lockKey = `${trainNumber}:${departureDate}:${coach.coachNumber}`;
    return {
      totalUnits: coach.totalUnits,
      availableUnits: coach.availableUnits,
      lockedUnits: this.lockedCounts.get(lockKey) ?? 0,
    };
  }
}
