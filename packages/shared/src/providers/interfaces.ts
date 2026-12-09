import type {
  BerthDTO,
  BookingDTO,
  CancellationDTO,
  CoachClassCode,
  CoachSpecDTO,
  FareBreakdownDTO,
  PassengerInputDTO,
  PaymentIntentDTO,
  PaymentMethod,
  RouteStopDTO,
  StationDTO,
  TrainSearchQuery,
  TrainSummaryDTO,
} from '../types/railway.js';

export interface HoldBerthsRequest {
  trainNumber: string;
  coachNumber: string;
  berthCodes: string[];
  holdSeconds?: number;
}

export interface HoldBerthsResult {
  holdToken: string;
  expiresAt: string;
  berths: BerthDTO[];
}

export interface CreateBookingProviderRequest {
  userId: string;
  trainNumber: string;
  coachNumber: string;
  classCode?: CoachClassCode;
  originCode?: string;
  destinationCode?: string;
  berthCodes?: string[];
  preferredBerthCode?: string;
  passengers: PassengerInputDTO[];
  departureDate: string;
  idempotencyKey?: string;
  expiresInSeconds?: number;
}

export interface RailwayProvider {
  readonly providerName: string;
  getStations(query?: string): Promise<StationDTO[]>;
  searchTrains(query: TrainSearchQuery): Promise<TrainSummaryDTO[]>;
  getTrainDetails(trainNumber: string): Promise<TrainSummaryDTO | null>;
  getRouteStops(trainNumber: string): Promise<RouteStopDTO[]>;
  getCoaches(trainNumber: string): Promise<CoachSpecDTO[]>;
  getCoachAvailability(
    trainNumber: string,
    coachNumber: string
  ): Promise<CoachSpecDTO | null>;
  calculateFare(
    trainNumber: string,
    classCode: CoachClassCode,
    unitCount: number
  ): Promise<FareBreakdownDTO>;
  holdBerths(request: HoldBerthsRequest): Promise<HoldBerthsResult>;
  createBooking(request: CreateBookingProviderRequest): Promise<BookingDTO>;
  confirmBooking(bookingId: string): Promise<BookingDTO>;
  cancelBooking(bookingId: string, reason: string): Promise<CancellationDTO>;
  getBookingByPnr(pnr: string): Promise<BookingDTO | null>;
  listBookingsByUser(userId: string): Promise<BookingDTO[]>;
}

export interface CreatePaymentIntentRequest {
  bookingId: string;
  amountInr: number;
  method: PaymentMethod;
  customerEmail: string;
}

export interface VerifyPaymentRequest {
  paymentIntentId: string;
  providerSignature?: string;
  simulateFailure?: boolean;
}

export interface RefundRequest {
  paymentIntentId: string;
  amountInr: number;
  reason?: string;
}

export interface PaymentProvider {
  readonly providerName: string;
  createPaymentIntent(request: CreatePaymentIntentRequest): Promise<PaymentIntentDTO>;
  markPaymentPending(paymentIntentId: string): Promise<PaymentIntentDTO>;
  verifyPayment(request: VerifyPaymentRequest): Promise<PaymentIntentDTO>;
  requestRefund(request: RefundRequest): Promise<PaymentIntentDTO>;
  refundPayment(paymentIntentId: string, amountInr: number): Promise<PaymentIntentDTO>;
  getIntent(paymentIntentId: string): Promise<PaymentIntentDTO | null>;
  listPaymentsByBooking(bookingId: string): Promise<PaymentIntentDTO[]>;
}
