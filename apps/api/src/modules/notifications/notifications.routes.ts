import { Router } from 'express';
import { NotFoundError } from '../../errors/AppError.js';
import { optionalAuthenticate } from '../../middleware/auth.js';
import { asyncHandler, getParam } from '../../utils/asyncHandler.js';
import { notificationsService } from './notifications.service.js';

export const notificationsRouter = Router();

notificationsRouter.get(
  '/',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const userId = req.user?.userId ?? 'usr-demo-traveler';
    res.json({ success: true, data: notificationsService.listForUser(userId) });
  })
);

notificationsRouter.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const updated = notificationsService.markRead(getParam(req, 'id'));
    if (!updated) throw new NotFoundError('Notification');
    res.json({ success: true, data: updated });
  })
);
