import type {
  AdminOverviewDTO,
  AdminUserSummaryDTO,
  AuditLogDTO,
  BookingDTO,
  CancellationDTO,
  CoachClassCode,
  CoachSpecDTO,
  FareBreakdownDTO,
  NotificationDTO,
  PaginatedResult,
  PassengerInputDTO,
  PaymentIntentDTO,
  PaymentMethod,
  RouteStopDTO,
  StationDTO,
  TrainSearchQuery,
  TrainSummaryDTO,
  UserProfileDTO,
} from '@railverse/shared';
import { apiRequest } from './apiClient';

export const railwayApi = {
  getHealth: () =>
    apiRequest<{
      status: string;
      database: string;
      providers: { railway: string; payment: string };
    }>('/health'),

  getStations: (q?: string) =>
    apiRequest<StationDTO[]>(`/stations${q ? `?q=${encodeURIComponent(q)}` : ''}`),

  searchTrains: (query: TrainSearchQuery) => {
    const params = new URLSearchParams({
      from: query.from,
      to: query.to,
      date: query.date,
    });
    if (query.classCode) params.set('classCode', query.classCode);
    return apiRequest<TrainSummaryDTO[]>(`/trains/search?${params.toString()}`);
  },

  getTrainDetails: (trainNumber: string) =>
    apiRequest<TrainSummaryDTO>(`/trains/${encodeURIComponent(trainNumber)}`),

  getRouteStops: (trainNumber: string) =>
    apiRequest<RouteStopDTO[]>(`/routes/${encodeURIComponent(trainNumber)}`),

  getCoaches: (trainNumber: string) =>
    apiRequest<CoachSpecDTO[]>(`/coaches/${encodeURIComponent(trainNumber)}`),

  getCoach: (trainNumber: string, coachNumber: string) =>
    apiRequest<CoachSpecDTO>(
      `/coaches/${encodeURIComponent(trainNumber)}/${encodeURIComponent(coachNumber)}`
    ),

  calculateFare: (trainNumber: string, classCode: CoachClassCode, unitCount: number) =>
    apiRequest<FareBreakdownDTO>(
      `/fares?trainNumber=${encodeURIComponent(trainNumber)}&classCode=${classCode}&unitCount=${unitCount}`
    ),

  createBooking: (payload: {
    trainNumber: string;
    coachNumber: string;
    berthCodes?: string[];
    preferredBerthCode?: string;
    departureDate: string;
    passengers: PassengerInputDTO[];
  }) =>
    apiRequest<BookingDTO>('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMyBookings: () => apiRequest<BookingDTO[]>('/bookings/my'),

  getBookingByPnr: (pnr: string) =>
    apiRequest<BookingDTO>(`/bookings/pnr/${encodeURIComponent(pnr)}`),

  getBookingByReference: (ref: string) =>
    apiRequest<BookingDTO>(`/bookings/ref/${encodeURIComponent(ref)}`),

  createPaymentIntent: (bookingId: string, method: PaymentMethod) =>
    apiRequest<PaymentIntentDTO>('/payments/intent', {
      method: 'POST',
      body: JSON.stringify({ bookingId, method }),
    }),

  markPaymentPending: (paymentIntentId: string) =>
    apiRequest<PaymentIntentDTO>(`/payments/${encodeURIComponent(paymentIntentId)}/pending`, {
      method: 'POST',
    }),

  verifyPayment: (paymentIntentId: string, simulateFailure = false) =>
    apiRequest<{ payment: PaymentIntentDTO; booking: BookingDTO }>('/payments/verify', {
      method: 'POST',
      body: JSON.stringify({ paymentIntentId, simulateFailure }),
    }),

  requestPaymentRefund: (paymentIntentId: string, reason: string) =>
    apiRequest<PaymentIntentDTO>(`/payments/${encodeURIComponent(paymentIntentId)}/refund-request`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  completePaymentRefund: (paymentIntentId: string, reason: string) =>
    apiRequest<{ payment: PaymentIntentDTO; cancellation: CancellationDTO | null }>(
      `/payments/${encodeURIComponent(paymentIntentId)}/refund-complete`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }
    ),

  getBookingPayments: (bookingId: string) =>
    apiRequest<PaymentIntentDTO[]>(`/payments/booking/${encodeURIComponent(bookingId)}`),

  cancelBooking: (bookingId: string, reason: string) =>
    apiRequest<CancellationDTO>(`/cancellations/${encodeURIComponent(bookingId)}`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  getNotifications: () => apiRequest<NotificationDTO[]>('/notifications'),

  login: (email: string, password: string) =>
    apiRequest<{
      accessToken: string;
      refreshToken: string;
      user: { id: string; fullName: string; email: string; role: 'USER' | 'ADMIN' };
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: { fullName: string; email: string; password: string; phone?: string }) =>
    apiRequest<{
      accessToken: string;
      refreshToken: string;
      user: { id: string; fullName: string; email: string; role: 'USER' | 'ADMIN' };
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // ---- Authenticated User Dashboard Endpoints (/api/v1/user/*) ----

  getUserDashboard: () =>
    apiRequest<{
      isDemoPortal: true;
      profile: UserProfileDTO;
      bookings: BookingDTO[];
      upcomingJourneys: BookingDTO[];
      previousBookings: BookingDTO[];
      cancellations: BookingDTO[];
      payments: PaymentIntentDTO[];
      notifications: NotificationDTO[];
    }>('/user/dashboard'),

  updateUserProfile: (payload: {
    fullName?: string;
    phone?: string;
    preferredClass?: CoachClassCode;
    preferredBerth?: PassengerInputDTO['berthPreference'];
    emailAlerts?: boolean;
    smsAlerts?: boolean;
  }) =>
    apiRequest<UserProfileDTO>('/user/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  changeUserPassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ updated: boolean }>('/user/password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  // ---- Protected Admin Endpoints (/api/v1/admin/*) ----

  getAdminOverview: () => apiRequest<AdminOverviewDTO>('/admin/overview'),

  getAdminTrains: (params: { search?: string; status?: string; page?: number; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.status) q.set('status', params.status);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return apiRequest<PaginatedResult<TrainSummaryDTO>>(`/admin/trains?${q.toString()}`);
  },

  createAdminTrain: (payload: {
    trainNumber: string;
    name: string;
    journeyName: string;
    originCode: string;
    destinationCode: string;
    departureTime: string;
    arrivalTime: string;
    departureDate: string;
    durationLabel: string;
    boardingPlatform: string;
    trainType: string;
    coachClasses: CoachClassCode[];
    baseFareScale: number;
  }) =>
    apiRequest<TrainSummaryDTO>('/admin/trains', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateAdminTrain: (
    trainNumber: string,
    patch: {
      name?: string;
      journeyName?: string;
      departureTime?: string;
      arrivalTime?: string;
      departureDate?: string;
      durationLabel?: string;
      boardingPlatform?: string;
      isActive?: boolean;
    }
  ) =>
    apiRequest<TrainSummaryDTO>(`/admin/trains/${encodeURIComponent(trainNumber)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  getAdminStations: (params: { search?: string; page?: number; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return apiRequest<PaginatedResult<StationDTO>>(`/admin/stations?${q.toString()}`);
  },

  createAdminStation: (payload: Omit<StationDTO, 'id'>) =>
    apiRequest<StationDTO>('/admin/stations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAdminSchedules: () =>
    apiRequest<
      Array<{
        trainNumber: string;
        trainName: string;
        departureTime: string;
        arrivalTime: string;
        departureDate: string;
        platform: string;
        isActive: boolean;
        stops: RouteStopDTO[];
      }>
    >('/admin/schedules'),

  updateAdminSchedule: (trainNumber: string, stops: RouteStopDTO[]) =>
    apiRequest<RouteStopDTO[]>(`/admin/schedules/${encodeURIComponent(trainNumber)}`, {
      method: 'PATCH',
      body: JSON.stringify({ stops }),
    }),

  getAdminInventory: (params: { trainNumber?: string; classCode?: string; page?: number; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.trainNumber) q.set('trainNumber', params.trainNumber);
    if (params.classCode) q.set('classCode', params.classCode);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return apiRequest<
      PaginatedResult<{
        trainNumber: string;
        trainName: string;
        isTrainActive: boolean;
        coachNumber: string;
        classCode: CoachClassCode;
        className: string;
        fareInr: number;
        totalUnits: number;
        availableUnits: number;
        reservedOrUnavailableUnits: number;
        sampleBerths: Array<{ code: string; position: string; status: string }>;
      }>
    >(`/admin/inventory?${q.toString()}`);
  },

  updateAdminCoach: (
    trainNumber: string,
    coachNumber: string,
    patch: { fareInr?: number; berthCode?: string; berthStatus?: 'AVAILABLE' | 'UNAVAILABLE' | 'DEMO_RESERVED' }
  ) =>
    apiRequest<CoachSpecDTO>(
      `/admin/coaches/${encodeURIComponent(trainNumber)}/${encodeURIComponent(coachNumber)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }
    ),

  getAdminBookings: (params: { search?: string; status?: string; classCode?: string; page?: number; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.status) q.set('status', params.status);
    if (params.classCode) q.set('classCode', params.classCode);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return apiRequest<PaginatedResult<BookingDTO>>(`/admin/bookings?${q.toString()}`);
  },

  getAdminCancellations: (params: { search?: string; page?: number; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return apiRequest<PaginatedResult<BookingDTO>>(`/admin/cancellations?${q.toString()}`);
  },

  getAdminPayments: (params: { status?: string; method?: string; search?: string; page?: number; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.status) q.set('status', params.status);
    if (params.method) q.set('method', params.method);
    if (params.search) q.set('search', params.search);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return apiRequest<PaginatedResult<PaymentIntentDTO>>(`/admin/payments?${q.toString()}`);
  },

  getAdminUsers: (params: { search?: string; role?: string; page?: number; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.role) q.set('role', params.role);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return apiRequest<PaginatedResult<AdminUserSummaryDTO>>(`/admin/users?${q.toString()}`);
  },

  updateAdminUser: (userId: string, patch: { role?: 'USER' | 'ADMIN'; isActive?: boolean }) =>
    apiRequest<AdminUserSummaryDTO>(`/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  getAdminAuditLogs: (params: { action?: string; search?: string; page?: number; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.action) q.set('action', params.action);
    if (params.search) q.set('search', params.search);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return apiRequest<PaginatedResult<AuditLogDTO>>(`/admin/audit-logs?${q.toString()}`);
  },
};
