import { z } from 'zod';

export const coachClassCodeSchema = z.enum(['1A', '2A', '3A', 'SL', 'CC', 'EC']);
export const berthPositionSchema = z.enum([
  'LOWER',
  'MIDDLE',
  'UPPER',
  'SIDE_LOWER',
  'SIDE_UPPER',
  'WINDOW',
  'AISLE',
  'CABIN',
]);
export const paymentMethodSchema = z.enum(['UPI', 'CARD', 'NETBANKING']);

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Must be a valid 10-digit Indian mobile number')
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(16),
});

export const trainSearchSchema = z.object({
  from: z.string().trim().min(2).max(10).toUpperCase().default('JU'),
  to: z.string().trim().min(2).max(10).toUpperCase().default('JSM'),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
    .default('2027-10-14'),
  classCode: coachClassCodeSchema.optional(),
});

export const fareQuerySchema = z.object({
  trainNumber: z.string().trim().min(3).max(10),
  classCode: coachClassCodeSchema,
  unitCount: z.coerce.number().int().min(1).max(6).default(1),
});

export const holdBerthsSchema = z.object({
  trainNumber: z.string().trim().min(3).max(10),
  coachNumber: z.string().trim().min(1).max(6),
  berthCodes: z.array(z.string().trim().min(1).max(10)).min(1).max(6),
});

export const passengerSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  age: z.coerce.number().int().min(1).max(115),
  gender: z.enum(['M', 'F', 'O']),
  berthPreference: berthPositionSchema.optional(),
  idProofType: z.enum(['AADHAAR', 'PASSPORT', 'PAN']).optional(),
});

export const createBookingSchema = z.object({
  trainNumber: z.string().trim().min(3).max(10),
  coachNumber: z.string().trim().min(1).max(6),
  classCode: coachClassCodeSchema.optional(),
  originCode: z.string().trim().min(2).max(10).toUpperCase().optional(),
  destinationCode: z.string().trim().min(2).max(10).toUpperCase().optional(),
  berthCodes: z.array(z.string().trim().min(1).max(10)).min(1).max(6).optional(),
  preferredBerthCode: z.string().trim().min(1).max(10).optional(),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  passengers: z.array(passengerSchema).min(1).max(6),
  idempotencyKey: z.string().trim().min(6).max(128).optional(),
  expiresInSeconds: z.coerce.number().int().min(1).max(3600).optional(),
});

export const createPaymentSchema = z.object({
  bookingId: z.string().trim().min(3),
  method: paymentMethodSchema.default('UPI'),
  idempotencyKey: z.string().trim().min(6).max(128).optional(),
});

export const verifyPaymentSchema = z.object({
  paymentIntentId: z.string().trim().min(3),
  providerSignature: z.string().optional(),
  simulateFailure: z.boolean().optional(),
});

export const refundPaymentSchema = z.object({
  reason: z.string().trim().min(3).max(240).default('Customer requested demo refund'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Must be a valid 10-digit Indian mobile number')
    .optional(),
  preferredClass: coachClassCodeSchema.optional(),
  preferredBerth: berthPositionSchema.optional(),
  emailAlerts: z.boolean().optional(),
  smsAlerts: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export const adminCreateStationSchema = z.object({
  code: z.string().trim().min(2).max(6).toUpperCase(),
  name: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  zone: z.string().trim().min(2).max(10).toUpperCase(),
  platforms: z.coerce.number().int().min(1).max(24).default(4),
});

export const adminCreateTrainSchema = z.object({
  trainNumber: z.string().trim().regex(/^\d{4,6}$/, 'Train number must be 4-6 digits'),
  name: z.string().trim().min(3).max(80),
  journeyName: z.string().trim().min(3).max(100),
  originCode: z.string().trim().min(2).max(6).toUpperCase(),
  destinationCode: z.string().trim().min(2).max(6).toUpperCase(),
  departureTime: z.string().regex(/^\d{2}:\d{2}$/),
  arrivalTime: z.string().regex(/^\d{2}:\d{2}$/),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default('2027-10-14'),
  durationLabel: z.string().trim().min(2).max(30).default('6h 15m'),
  boardingPlatform: z.string().trim().min(1).max(16).default('PF 01'),
  trainType: z.string().trim().min(3).max(60).default('Demo LHB Express'),
  coachClasses: z.array(coachClassCodeSchema).min(1).max(6).default(['SL', '3A', '2A']),
  baseFareScale: z.coerce.number().min(0.5).max(3).default(1),
});

export const adminUpdateTrainSchema = z.object({
  name: z.string().trim().min(3).max(80).optional(),
  journeyName: z.string().trim().min(3).max(100).optional(),
  departureTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  arrivalTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  durationLabel: z.string().trim().min(2).max(30).optional(),
  boardingPlatform: z.string().trim().min(1).max(16).optional(),
  isActive: z.boolean().optional(),
});

export const adminUpdateScheduleSchema = z.object({
  stops: z
    .array(
      z.object({
        sequence: z.coerce.number().int().min(1),
        stationCode: z.string().trim().min(2).max(6).toUpperCase(),
        stationName: z.string().trim().min(2).max(80),
        arrivalTime: z.string().nullable(),
        departureTime: z.string().nullable(),
        distanceKm: z.coerce.number().int().min(0),
        platform: z.string().trim().min(1).max(10),
        haltMinutes: z.coerce.number().int().min(0).max(60),
      })
    )
    .min(2),
});

export const adminUpdateCoachSchema = z.object({
  fareInr: z.coerce.number().int().min(100).max(50000).optional(),
  berthCode: z.string().trim().min(1).max(10).optional(),
  berthStatus: z.enum(['AVAILABLE', 'UNAVAILABLE', 'DEMO_RESERVED']).optional(),
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(['USER', 'ADMIN']).optional(),
  isActive: z.boolean().optional(),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().min(3).max(240).default('Customer requested cancellation'),
});
