import { Router } from 'express';
import { trainSearchSchema } from '@railverse/shared';
import { NotFoundError } from '../../errors/AppError.js';
import { validateRequest } from '../../middleware/validate.js';
import { getRailwayProvider } from '../../providers/ProviderRegistry.js';
import { asyncHandler, getParam } from '../../utils/asyncHandler.js';

export const trainsRouter = Router();

trainsRouter.get(
  '/search',
  validateRequest({ query: trainSearchSchema }),
  asyncHandler(async (req, res) => {
    const trains = await getRailwayProvider().searchTrains(req.query as never);
    res.json({ success: true, data: trains });
  })
);

trainsRouter.get(
  '/:trainNumber',
  asyncHandler(async (req, res) => {
    const train = await getRailwayProvider().getTrainDetails(getParam(req, 'trainNumber'));
    if (!train) throw new NotFoundError(`Train ${req.params.trainNumber}`);
    res.json({ success: true, data: train });
  })
);
