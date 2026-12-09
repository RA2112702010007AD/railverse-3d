import crypto from 'node:crypto';
import type { CoachClassCode as PrismaClassCode } from '@prisma/client';
import type {
  AuditLogDTO,
  BerthDTO,
  BookingDTO,
  BookingStatus,
  CancellationDTO,
  CoachClassCode,
  CoachSpecDTO,
  CreateBookingProviderRequest,
  FareBreakdownDTO,
  PaymentIntentDTO,
  TrainSummaryDTO,
} from '@railverse/shared';

export const DEMO_DOCUMENT_NOTICE =
  'SIMULATED DEMO BOOKING — NOT A VALID INDIAN RAILWAYS TRAVEL DOCUMENT';

export const DEMO_ALLOCATION_NOTE =
  'Simulated demo allocation based on your 3D berth preference (not a real Indian Railways / IRCTC reservation)';

export const DEFAULT_BOOKING_TTL_SECONDS = 15 * 60;

export function generateDemoBookingReference(): string {
  const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `RV-DEMO-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

export function buildBookingPayloadHash(req: CreateBookingProviderRequest): string {
  const normalized = {
    trainNumber: req.trainNumber,
    coachNumber: req.coachNumber.toUpperCase(),
    classCode: req.classCode ?? null,
    departureDate: req.departureDate,
    preferredBerthCode: req.preferredBerthCode ?? null,
    berthCodes: req.berthCodes ?? null,
    passengers: req.passengers.map((p) => ({
      fullName: p.fullName.trim().toUpperCase(),
      age: p.age,
      gender: p.gender,
      berthPreference: p.berthPreference ?? null,
    })),
  };
  return crypto.createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
}

export function passengerFingerprint(p: {
  fullName: string;
  age: number;
  gender: string;
}): string {
  const normalizedName = p.fullName.trim().replace(/\s+/g, ' ').toUpperCase();
  return `${normalizedName}|${p.age}|${p.gender.toUpperCase()}`;
}

export function toPrismaClassCode(code: CoachClassCode): PrismaClassCode {
  switch (code) {
    case '1A':
      return 'FIRST_AC';
    case '2A':
      return 'SECOND_AC';
    case '3A':
      return 'THIRD_AC';
    case 'SL':
      return 'SL';
    case 'CC':
      return 'CC';
    case 'EC':
      return 'EC';
  }
}

export function fromPrismaClassCode(code: PrismaClassCode): CoachClassCode {
  switch (code) {
    case 'FIRST_AC':
      return '1A';
    case 'SECOND_AC':
      return '2A';
    case 'THIRD_AC':
      return '3A';
    case 'SL':
      return 'SL';
    case 'CC':
      return 'CC';
    case 'EC':
      return 'EC';
  }
}

export interface BookingExecutionContext {
  requestId?: string;
  actorId?: string;
}

export interface CreateBookingTransactionPayload {
  request: CreateBookingProviderRequest;
  payloadHash: string;
  train: TrainSummaryDTO;
  coach: CoachSpecDTO;
  fare: FareBreakdownDTO;
  expiresAt: Date;
  ctx: BookingExecutionContext;
}

export interface CreateBookingTransactionResult {
  booking: BookingDTO;
  idempotentReplay: boolean;
}

export interface BookingRepository {
  createBookingAtomic(
    payload: CreateBookingTransactionPayload,
    allocateFn: (availableSeats: BerthDTO[]) => BerthDTO[]
  ): Promise<CreateBookingTransactionResult>;
  confirmBookingAtomic(
    bookingId: string,
    payment: PaymentIntentDTO,
    ctx: BookingExecutionContext
  ): Promise<BookingDTO>;
  failBookingAtomic(
    bookingId: string,
    reason: string,
    ctx: BookingExecutionContext,
    payment?: PaymentIntentDTO
  ): Promise<BookingDTO>;
  cancelBookingAtomic(
    bookingId: string,
    reason: string,
    ctx: BookingExecutionContext
  ): Promise<CancellationDTO>;
  expireStaleBookings(now?: Date): Promise<string[]>;
  getBookingById(bookingId: string): Promise<BookingDTO | null>;
  getBookingByReference(reference: string): Promise<BookingDTO | null>;
  listBookingsByUser(userId: string): Promise<BookingDTO[]>;
  listAllBookings(): Promise<BookingDTO[]>;
  getAuditLogsForBooking(bookingId: string): Promise<AuditLogDTO[]>;
  listRecentAuditLogs(limit?: number): Promise<AuditLogDTO[]>;
  recordAudit?(entry: Omit<AuditLogDTO, 'id' | 'createdAt'>): Promise<AuditLogDTO>;
  getAvailabilitySnapshot?(
    trainNumber: string,
    coachNumber: string,
    departureDate: string
  ): Promise<{ totalUnits: number; availableUnits: number; lockedUnits: number } | null>;
}

export const ACTIVE_RESERVATION_STATUSES: ReadonlySet<BookingStatus> = new Set([
  'INITIATED',
  'PENDING_PAYMENT',
  'CONFIRMED',
]);
