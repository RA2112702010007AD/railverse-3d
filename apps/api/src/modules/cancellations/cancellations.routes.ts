import { Router } from 'express';
import { cancelBookingSchema } from '@railverse/shared';
import { optionalAuthenticate } from '../../middleware/auth.js';
import { validateRequest } from '../../middleware/validate.js';
import { NotFoundError } from '../../errors/AppError.js';
import { getPaymentProvider } from '../../providers/ProviderRegistry.js';
import { asyncHandler, getParam } from '../../utils/asyncHandler.js';
import { assertRecordOwnership } from '../../utils/ownership.js';
import { getBookingEngine } from '../bookings/bookingEngineRegistry.js';
import { notificationsService } from '../notifications/notifications.service.js';

export const cancellationsRouter = Router();

cancellationsRouter.post(
  '/:bookingId',
  optionalAuthenticate,
  validateRequest({ body: cancelBookingSchema }),
  asyncHandler(async (req, res) => {
    const actorId = req.user?.userId ?? 'usr-demo-traveler';
    const bookingId = getParam(req, 'bookingId');

    const engine = getBookingEngine();
    const targetBooking = await engine.getBookingById(bookingId);
    if (!targetBooking) throw new NotFoundError(`Booking ${bookingId}`);
    assertRecordOwnership(req, targetBooking.userId);

    const cancellation = await engine.cancelBooking(bookingId, req.body.reason, {
      actorId,
      requestId: req.requestId,
    });

    // Synchronize mock payment provider status: SUCCEEDED -> REFUND_REQUESTED -> REFUNDED
    const paymentProvider = getPaymentProvider();
    const payments = await paymentProvider.listPaymentsByBooking(bookingId);
    for (const p of payments) {
      if (p.status === 'SUCCEEDED' || p.status === 'REFUND_REQUESTED') {
        await paymentProvider.requestRefund({
          paymentIntentId: p.id,
          amountInr: cancellation.refundAmountInr,
          reason: req.body.reason,
        });
        await paymentProvider.refundPayment(p.id, cancellation.refundAmountInr);
      }
    }

    notificationsService.addNotification({
      userId: actorId,
      channel: 'EMAIL',
      title: `Demo Booking ${cancellation.status} · ${cancellation.bookingReference}`,
      message:
        cancellation.refundAmountInr > 0
          ? `Simulated refund of ₹${cancellation.refundAmountInr} completed.`
          : 'Unpaid demo booking cancelled and seats released.',
      pnr: cancellation.bookingReference,
    });

    res.json({ success: true, data: cancellation });
  })
);
