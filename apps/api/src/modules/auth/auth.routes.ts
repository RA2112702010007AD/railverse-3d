import { Router } from 'express';
import { loginSchema, refreshTokenSchema, registerSchema } from '@railverse/shared';
import { authenticate } from '../../middleware/auth.js';
import { validateRequest } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { authService } from './auth.service.js';

export const authRouter = Router();

authRouter.post(
  '/register',
  validateRequest({ body: registerSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.register(req.body);
    res.status(201).json({ success: true, data: result });
  })
);

authRouter.post(
  '/login',
  validateRequest({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.login(req.body);
    res.json({ success: true, data: result });
  })
);

authRouter.post(
  '/refresh',
  validateRequest({ body: refreshTokenSchema }),
  asyncHandler(async (req, res) => {
    const result = authService.refresh(req.body.refreshToken);
    res.json({ success: true, data: result });
  })
);

authRouter.post(
  '/logout',
  asyncHandler(async (req, res) => {
    authService.logout(typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : undefined);
    res.json({ success: true, data: { loggedOut: true } });
  })
);

authRouter.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const profile = authService.getProfile(req.user!.userId);
    res.json({ success: true, data: profile });
  })
);
