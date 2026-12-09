export type CoachClassCode = '1A' | '2A' | '3A' | 'SL' | 'CC' | 'EC';

export type BerthPosition =
  | 'LOWER'
  | 'MIDDLE'
  | 'UPPER'
  | 'SIDE_LOWER'
  | 'SIDE_UPPER'
  | 'WINDOW'
  | 'AISLE'
  | 'CABIN';

export type BerthStatus =
  | 'AVAILABLE'
  | 'SELECTED'
  | 'UNAVAILABLE'
  | 'DEMO_RESERVED';

export type BookingStatus =
  | 'INITIATED'
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED';

export type PaymentStatus =
  | 'INITIATED'
  | 'PENDING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'REFUND_REQUESTED'
  | 'REFUNDED';

export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING';

export type UserRole = 'USER' | 'ADMIN';

export interface StationDTO {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  zone: string;
  platforms: number;
}

export interface RouteStopDTO {
  sequence: number;
  stationCode: string;
  stationName: string;
  arrivalTime: string | null;
  departureTime: string | null;
  distanceKm: number;
  platform: string;
  haltMinutes: number;
}

export interface BerthDTO {
  id: string;
  code: string;
  berthNumber: number;
  row: number;
  column: number;
  bayNumber?: number;
  compartmentLabel?: string;
  position: BerthPosition;
  status: BerthStatus;
  fareInr: number;
  localPosition: [number, number, number];
  cameraEyePosition: [number, number, number];
  cameraLookAt: [number, number, number];
  windowSide: 'NORTH' | 'SOUTH';
}

export interface CoachSpecDTO {
  id: string;
  coachNumber: string;
  classCode: CoachClassCode;
  className: string;
  displaySubtitle: string;
  layoutLabel: string;
  perkLabel: string;
  fareInr: number;
  fareUnitLabel: 'per guest' | 'for two';
  totalUnits: number;
  availableUnits: number;
  trackOffsetX: number;
  accentHex: string;
  isIllustrativeLayout: boolean;
  layoutSourceLabel: string;
  interiorCameraDefault: {
    position: [number, number, number];
    lookAt: [number, number, number];
  };
  berths: BerthDTO[];
}

export interface TrainSummaryDTO {
  id: string;
  trainNumber: string;
  name: string;
  journeyName: string;
  durationLabel: string;
  originCode: string;
  originName: string;
  destinationCode: string;
  destinationName: string;
  departureTime: string;
  arrivalTime: string;
  departureDate: string;
  boardingPlatform: string;
  trainType: string;
  isIllustrativeLayout: boolean;
  isActive?: boolean;
  coaches: CoachSpecDTO[];
}

export interface TrainSearchQuery {
  from: string;
  to: string;
  date: string;
  classCode?: CoachClassCode;
}

export interface FareBreakdownDTO {
  trainNumber: string;
  coachNumber: string;
  classCode: CoachClassCode;
  unitCount: number;
  baseFareInr: number;
  cateringChargeInr: number;
  gstInr: number;
  convenienceFeeInr: number;
  totalFareInr: number;
  currency: 'INR';
}

export interface PassengerInputDTO {
  fullName: string;
  age: number;
  gender: 'M' | 'F' | 'O';
  berthPreference?: BerthPosition;
  idProofType?: 'AADHAAR' | 'PASSPORT' | 'PAN';
}

export interface AuditLogDTO {
  id: string;
  entityType: string;
  entityId: string;
  bookingId?: string;
  actorId?: string;
  action: string;
  previousState?: string;
  nextState?: string;
  requestId?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface BookingDTO {
  id: string;
  bookingReference: string;
  pnr: string;
  isDemoBooking: boolean;
  documentNotice: string;
  userId: string;
  trainNumber: string;
  trainName: string;
  journeyName: string;
  originCode: string;
  originName: string;
  destinationCode: string;
  destinationName: string;
  departureDate: string;
  boardingTime: string;
  platform: string;
  coachNumber: string;
  classCode: CoachClassCode;
  className: string;
  berthCodes: string[];
  passengers: PassengerInputDTO[];
  fare: FareBreakdownDTO;
  status: BookingStatus;
  preferredBerthCode?: string;
  allocationNote: string;
  idempotencyKey?: string;
  expiresAt?: string;
  createdAt: string;
  confirmedAt?: string;
  failedAt?: string;
  cancelledAt?: string;
  refundedAt?: string;
  auditLogs?: AuditLogDTO[];
}

export interface PaymentIntentDTO {
  id: string;
  bookingId: string;
  amountInr: number;
  currency: 'INR';
  method: PaymentMethod;
  status: PaymentStatus;
  isSimulated: boolean;
  sandboxNotice: string;
  providerRef: string;
  upiDeepLink?: string;
  failureReason?: string;
  refundAmountInr?: number;
  refundReason?: string;
  createdAt: string;
  updatedAt?: string;
  refundRequestedAt?: string;
  refundCompletedAt?: string;
}

export interface CancellationDTO {
  id: string;
  bookingId: string;
  bookingReference: string;
  pnr: string;
  reason: string;
  status: 'CANCELLED' | 'REFUNDED';
  refundAmountInr: number;
  cancellationFeeInr: number;
  cancelledAt: string;
  refundedAt?: string;
}

export interface NotificationDTO {
  id: string;
  userId: string;
  channel: 'EMAIL' | 'SMS' | 'IN_APP';
  title: string;
  message: string;
  pnr?: string;
  read: boolean;
  createdAt: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UserAccountSettingsDTO {
  preferredClass: CoachClassCode;
  preferredBerth: BerthPosition;
  emailAlerts: boolean;
  smsAlerts: boolean;
}

export interface UserProfileDTO {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  settings: UserAccountSettingsDTO;
  createdAt: string;
}

export interface AdminUserSummaryDTO {
  id: string;
  fullName: string;
  email: string;
  maskedPhone?: string;
  role: UserRole;
  isActive: boolean;
  bookingCount: number;
  createdAt: string;
}

export interface ClassInventoryMetricDTO {
  classCode: CoachClassCode;
  coachesCount: number;
  totalUnits: number;
  availableUnits: number;
  allocatedUnits: number;
}

export interface AdminOverviewDTO {
  isSimulated: true;
  metricsNotice: string;
  railwayProvider: string;
  paymentProvider: string;
  activeTrains: number;
  activeDemoTrains: number;
  deactivatedDemoTrains: number;
  totalStations: number;
  registeredUsers: number;
  totalBookings: number;
  totalDemoBookings: number;
  confirmedBookings: number;
  totalDemoRevenueInr: number;
  statusBreakdown: Record<BookingStatus, number>;
  classInventory: ClassInventoryMetricDTO[];
  recentAuditLogs: AuditLogDTO[];
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}
