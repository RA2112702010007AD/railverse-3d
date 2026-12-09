import { Router } from 'express';
import {
  createPaymentSchema,
  refundPaymentSchema,
  verifyPaymentSchema,
} from '@railverse/shared';
import { ConflictError, NotFoundError } from '../../errors/AppError.js';
import { optionalAuthenticate } from '../../middleware/auth.js';
import { validateRequest } from '../../middleware/validate.js';
import { getPaymentProvider } from '../../providers/ProviderRegistry.js';
import { asyncHandler, getParam } from '../../utils/asyncHandler.js';
import { assertRecordOwnership } from '../../utils/ownership.js';
import { getBookingEngine } from '../bookings/bookingEngineRegistry.js';
import { notificationsService } from '../notifications/notifications.service.js';

export const paymentsRouter = Router();

paymentsRouter.post(
  '/intent',
  optionalAuthenticate,
  validateRequest({ body: createPaymentSchema }),
  asyncHandler(async (req, res) => {
    const booking = await getBookingEngine().getBookingById(req.body.bookingId);
    if (!booking) throw new NotFoundError(`Booking ${req.body.bookingId}`);
    assertRecordOwnership(req, booking.userId);

    if (booking.status !== 'PENDING_PAYMENT' && booking.status !== 'INITIATED') {
      throw new ConflictError(
        `Cannot initiate payment for booking ${booking.bookingReference} in status ${booking.status}`
      );
    }

    const intent = await getPaymentProvider().createPaymentIntent({
      bookingId: booking.id,
      amountInr: booking.fare.totalFareInr,
      method: req.body.method,
      customerEmail: req.user?.email ?? 'traveler@railverse.in',
    });

    res.status(201).json({ success: true, data: intent });
  })
);

paymentsRouter.post(
  '/:id/pending',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const id = getParam(req, 'id');
    const existing = await getPaymentProvider().getIntent(id);
    if (!existing) throw new NotFoundError(`PaymentIntent ${id}`);
    const bkg = await getBookingEngine().getBookingById(existing.bookingId);
    if (bkg) assertRecordOwnership(req, bkg.userId);

    const intent = await getPaymentProvider().markPaymentPending(id);
    res.json({ success: true, data: intent });
  })
);

paymentsRouter.post(
  '/verify',
  optionalAuthenticate,
  validateRequest({ body: verifyPaymentSchema }),
  asyncHandler(async (req, res) => {
    const existing = await getPaymentProvider().getIntent(req.body.paymentIntentId);
    if (!existing) throw new NotFoundError(`PaymentIntent ${req.body.paymentIntentId}`);
    const existingBkg = await getBookingEngine().getBookingById(existing.bookingId);
    if (existingBkg) assertRecordOwnership(req, existingBkg.userId);

    const payment = await getPaymentProvider().verifyPayment(req.body);
    const engine = getBookingEngine();
    const ctx = {
      actorId: req.user?.userId ?? 'usr-demo-traveler',
      requestId: req.requestId,
    };

    if (payment.status === 'FAILED') {
      const failedBooking = await engine.failBooking(
        payment.bookingId,
        'Mock payment marked failed during sandbox verification',
        ctx,
        payment
      );
      res.status(402).json({
        success: false,
        error: {
          code: 'PAYMENT_FAILED',
          message: `Simulated payment declined for ${failedBooking.bookingReference}; held demo berths released.`,
          details: { payment, booking: failedBooking },
          requestId: req.requestId,
        },
      });
      return;
    }

    const confirmedBooking = await engine.confirmBooking(payment.bookingId, payment, ctx);

    notificationsService.addNotification({
      userId: confirmedBooking.userId,
      channel: 'SMS',
      title: `Demo Booking Confirmed · ${confirmedBooking.bookingReference}`,
      message: `${confirmedBooking.className} ${confirmedBooking.coachNumber} (${confirmedBooking.berthCodes.join(', ')}) simulated allocation confirmed for ${confirmedBooking.departureDate}.`,
      pnr: confirmedBooking.bookingReference,
    });

    res.json({
      success: true,
      data: {
        payment,
        booking: confirmedBooking,
      },
    });
  })
);

paymentsRouter.post(
  '/:id/refund-request',
  optionalAuthenticate,
  validateRequest({ body: refundPaymentSchema }),
  asyncHandler(async (req, res) => {
    const id = getParam(req, 'id');
    const existing = await getPaymentProvider().getIntent(id);
    if (!existing) throw new NotFoundError(`PaymentIntent ${id}`);
    const bkg = await getBookingEngine().getBookingById(existing.bookingId);
    if (bkg) assertRecordOwnership(req, bkg.userId);

    const updated = await getPaymentProvider().requestRefund({
      paymentIntentId: id,
      amountInr: Math.max(0, existing.amountInr - Math.round(existing.amountInr * 0.1)),
      reason: req.body.reason,
    });

    res.json({ success: true, data: updated });
  })
);

paymentsRouter.post(
  '/:id/refund-complete',
  optionalAuthenticate,
  validateRequest({ body: refundPaymentSchema }),
  asyncHandler(async (req, res) => {
    const id = getParam(req, 'id');
    const existing = await getPaymentProvider().getIntent(id);
    if (!existing) throw new NotFoundError(`PaymentIntent ${id}`);
    const engine = getBookingEngine();
    const booking = await engine.getBookingById(existing.bookingId);
    if (booking) assertRecordOwnership(req, booking.userId);

    const requested = await getPaymentProvider().requestRefund({
      paymentIntentId: id,
      amountInr: Math.max(0, existing.amountInr - Math.round(existing.amountInr * 0.1)),
      reason: req.body.reason,
    });

    let cancellation = null;
    if (booking && booking.status !== 'CANCELLED' && booking.status !== 'REFUNDED') {
      cancellation = await engine.cancelBooking(booking.id, req.body.reason, {
        actorId: req.user?.userId ?? 'usr-demo-traveler',
        requestId: req.requestId,
      });
    }

    const refundedPayment = await getPaymentProvider().refundPayment(
      id,
      requested.refundAmountInr ?? existing.amountInr
    );

    res.json({
      success: true,
      data: {
        payment: refundedPayment,
        cancellation,
      },
    });
  })
);

paymentsRouter.get(
  '/booking/:bookingId',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const bookingId = getParam(req, 'bookingId');
    const booking = await getBookingEngine().getBookingById(bookingId);
    if (booking) assertRecordOwnership(req, booking.userId);
    const list = await getPaymentProvider().listPaymentsByBooking(bookingId);
    res.json({ success: true, data: list });
  })
);

paymentsRouter.get(
  '/:id',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const intent = await getPaymentProvider().getIntent(getParam(req, 'id'));
    if (!intent) throw new NotFoundError(`PaymentIntent ${req.params.id}`);
    const booking = await getBookingEngine().getBookingById(intent.bookingId);
    if (booking) assertRecordOwnership(req, booking.userId);
    res.json({ success: true, data: intent });
  })
);
