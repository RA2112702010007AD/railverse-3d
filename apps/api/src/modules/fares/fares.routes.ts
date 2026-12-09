import { Router } from 'express';
import { fareQuerySchema, type CoachClassCode } from '@railverse/shared';
import { validateRequest } from '../../middleware/validate.js';
import { getRailwayProvider } from '../../providers/ProviderRegistry.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const faresRouter = Router();

faresRouter.get(
  '/',
  validateRequest({ query: fareQuerySchema }),
  asyncHandler(async (req, res) => {
    const { trainNumber, classCode, unitCount } = req.query as unknown as {
      trainNumber: string;
      classCode: CoachClassCode;
      unitCount: number;
    };
    const breakdown = await getRailwayProvider().calculateFare(trainNumber, classCode, unitCount);
    res.json({ success: true, data: breakdown });
  })
);
