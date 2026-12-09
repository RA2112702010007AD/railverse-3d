import { Router } from 'express';
import { createBookingSchema } from '@railverse/shared';
import { z } from 'zod';
import { NotFoundError } from '../../errors/AppError.js';
import { optionalAuthenticate } from '../../middleware/auth.js';
import { validateRequest } from '../../middleware/validate.js';
import { asyncHandler, getParam } from '../../utils/asyncHandler.js';
import { assertRecordOwnership } from '../../utils/ownership.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { getBookingEngine } from './bookingEngineRegistry.js';

export const bookingsRouter = Router();

const failBookingBodySchema = z.object({
  reason: z.string().trim().min(2).max(240).default('Payment abandoned or failed'),
});

bookingsRouter.post(
  '/',
  optionalAuthenticate,
  validateRequest({ body: createBookingSchema }),
  asyncHandler(async (req, res) => {
    const userId = req.user?.userId ?? 'usr-demo-traveler';
    const headerIdem = req.header('Idempotency-Key') ?? req.header('X-Idempotency-Key');
    const idempotencyKey =
      req.body.idempotencyKey ?? (headerIdem ? headerIdem.trim() : undefined);

    const engine = getBookingEngine();
    const { booking, idempotentReplay } = await engine.initiateAndCreateBooking(
      {
        ...req.body,
        idempotencyKey,
        userId,
      },
      {
        actorId: userId,
        requestId: req.requestId,
      }
    );

    if (!idempotentReplay) {
      notificationsService.addNotification({
        userId,
        channel: 'IN_APP',
        title: `Demo Booking Initiated · ${booking.bookingReference}`,
        message: `${booking.trainName} (${booking.coachNumber} · ${booking.berthCodes.join(', ')}) awaiting mock payment.`,
        pnr: booking.bookingReference,
      });
    }

    res.status(idempotentReplay ? 200 : 201).json({
      success: true,
      data: booking,
      meta: { idempotentReplay },
    });
  })
);

bookingsRouter.get(
  '/my',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const userId = req.user?.userId ?? 'usr-demo-traveler';
    const bookings = await getBookingEngine().listBookingsByUser(userId);
    res.json({ success: true, data: bookings });
  })
);

bookingsRouter.post(
  '/expire-stale',
  asyncHandler(async (_req, res) => {
    const expiredBookingIds = await getBookingEngine().expireStaleBookings(new Date());
    res.json({
      success: true,
      data: {
        expiredCount: expiredBookingIds.length,
        expiredBookingIds,
      },
    });
  })
);

bookingsRouter.get(
  '/ref/:ref',
  asyncHandler(async (req, res) => {
    const ref = getParam(req, 'ref');
    const booking = await getBookingEngine().getBookingByReference(ref);
    if (!booking) throw new NotFoundError(`Demo booking reference ${ref}`);
    res.json({ success: true, data: booking });
  })
);

bookingsRouter.get(
  '/pnr/:pnr',
  asyncHandler(async (req, res) => {
    const pnr = getParam(req, 'pnr');
    const booking = await getBookingEngine().getBookingByReference(pnr);
    if (!booking) throw new NotFoundError(`Booking reference ${pnr}`);
    res.json({ success: true, data: booking });
  })
);

bookingsRouter.get(
  '/:id/audit',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const id = getParam(req, 'id');
    const booking = await getBookingEngine().getBookingById(id);
    if (!booking) throw new NotFoundError(`Booking ${id}`);
    assertRecordOwnership(req, booking.userId);
    const logs = await getBookingEngine().getAuditLogsForBooking(id);
    res.json({ success: true, data: logs });
  })
);

bookingsRouter.post(
  '/:id/fail',
  optionalAuthenticate,
  validateRequest({ body: failBookingBodySchema }),
  asyncHandler(async (req, res) => {
    const id = getParam(req, 'id');
    const existing = await getBookingEngine().getBookingById(id);
    if (!existing) throw new NotFoundError(`Booking ${id}`);
    assertRecordOwnership(req, existing.userId);
    const failed = await getBookingEngine().failBooking(id, req.body.reason, {
      actorId: req.user?.userId ?? 'usr-demo-traveler',
      requestId: req.requestId,
    });
    res.json({ success: true, data: failed });
  })
);

bookingsRouter.get(
  '/:id',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const id = getParam(req, 'id');
    const booking = await getBookingEngine().getBookingById(id);
    if (!booking) throw new NotFoundError(`Booking ${id}`);
    assertRecordOwnership(req, booking.userId);
    res.json({ success: true, data: booking });
  })
);
