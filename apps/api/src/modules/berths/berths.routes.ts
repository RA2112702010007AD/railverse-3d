import { Router } from 'express';
import { holdBerthsSchema } from '@railverse/shared';
import { NotFoundError } from '../../errors/AppError.js';
import { validateRequest } from '../../middleware/validate.js';
import { getRailwayProvider } from '../../providers/ProviderRegistry.js';
import { asyncHandler, getParam } from '../../utils/asyncHandler.js';

export const berthsRouter = Router();

berthsRouter.get(
  '/:trainNumber/:coachNumber',
  asyncHandler(async (req, res) => {
    const coach = await getRailwayProvider().getCoachAvailability(
      getParam(req, 'trainNumber'),
      getParam(req, 'coachNumber')
    );
    if (!coach) throw new NotFoundError(`Coach ${req.params.coachNumber}`);
    res.json({ success: true, data: coach.berths });
  })
);

berthsRouter.post(
  '/hold',
  validateRequest({ body: holdBerthsSchema }),
  asyncHandler(async (req, res) => {
    const result = await getRailwayProvider().holdBerths(req.body);
    res.status(201).json({ success: true, data: result });
  })
);
