import { Router } from 'express';
import { changePasswordSchema, updateProfileSchema } from '@railverse/shared';
import { NotFoundError } from '../../errors/AppError.js';
import { authenticate } from '../../middleware/auth.js';
import { validateRequest } from '../../middleware/validate.js';
import { mockPaymentProvider } from '../../providers/ProviderRegistry.js';
import { asyncHandler, getParam } from '../../utils/asyncHandler.js';
import { assertRecordOwnership } from '../../utils/ownership.js';
import { authService } from '../auth/auth.service.js';
import { getBookingEngine } from '../bookings/bookingEngineRegistry.js';
import { notificationsService } from '../notifications/notifications.service.js';

export const userRouter = Router();

// All /api/v1/user routes strictly require authenticated JWT identity
userRouter.use(authenticate);

userRouter.get(
  '/profile',
  asyncHandler(async (req, res) => {
    const profile = authService.getProfile(req.user!.userId);
    res.json({ success: true, data: profile });
  })
);

userRouter.patch(
  '/profile',
  validateRequest({ body: updateProfileSchema }),
  asyncHandler(async (req, res) => {
    const updated = authService.updateProfile(req.user!.userId, req.body);
    res.json({ success: true, data: updated });
  })
);

userRouter.patch(
  '/password',
  validateRequest({ body: changePasswordSchema }),
  asyncHandler(async (req, res) => {
    await authService.changePassword(
      req.user!.userId,
      req.body.currentPassword,
      req.body.newPassword
    );
    res.json({ success: true, data: { updated: true } });
  })
);

userRouter.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const userId = req.user!.userId;
    const profile = authService.getProfile(userId);
    const bookings = await getBookingEngine().listBookingsByUser(userId);
    const todayIso = new Date().toISOString().slice(0, 10);

    const upcomingJourneys = bookings.filter(
      (b) =>
        b.departureDate >= todayIso &&
        (b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT' || b.status === 'INITIATED')
    );

    const previousBookings = bookings.filter(
      (b) =>
        b.departureDate < todayIso ||
        b.status === 'CANCELLED' ||
        b.status === 'REFUNDED' ||
        b.status === 'FAILED'
    );

    const cancellations = bookings.filter(
      (b) => b.status === 'CANCELLED' || b.status === 'REFUNDED'
    );

    const ownBookingIds = new Set(bookings.map((b) => b.id));
    const payments = mockPaymentProvider
      .listAllIntents()
      .filter((p) => ownBookingIds.has(p.bookingId));

    const notifications = notificationsService.listForUser(userId);

    res.json({
      success: true,
      data: {
        isDemoPortal: true,
        profile,
        bookings,
        upcomingJourneys,
        previousBookings,
        cancellations,
        payments,
        notifications,
      },
    });
  })
);

userRouter.get(
  '/bookings/:id',
  asyncHandler(async (req, res) => {
    const id = getParam(req, 'id');
    const booking = await getBookingEngine().getBookingById(id);
    if (!booking) throw new NotFoundError(`Booking ${id}`);
    assertRecordOwnership(req, booking.userId);
    res.json({ success: true, data: booking });
  })
);

userRouter.get(
  '/payments',
  asyncHandler(async (req, res) => {
    const userBookings = await getBookingEngine().listBookingsByUser(req.user!.userId);
    const ids = new Set(userBookings.map((b) => b.id));
    const payments = mockPaymentProvider.listAllIntents().filter((p) => ids.has(p.bookingId));
    res.json({ success: true, data: payments });
  })
);

userRouter.get(
  '/cancellations',
  asyncHandler(async (req, res) => {
    const userBookings = await getBookingEngine().listBookingsByUser(req.user!.userId);
    const cancelled = userBookings.filter(
      (b) => b.status === 'CANCELLED' || b.status === 'REFUNDED'
    );
    res.json({ success: true, data: cancelled });
  })
);
