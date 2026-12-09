import { Router } from 'express';
import { NotFoundError } from '../../errors/AppError.js';
import { getRailwayProvider } from '../../providers/ProviderRegistry.js';
import { asyncHandler, getParam } from '../../utils/asyncHandler.js';

export const availabilityRouter = Router();

availabilityRouter.get(
  '/:trainNumber',
  asyncHandler(async (req, res) => {
    const coaches = await getRailwayProvider().getCoaches(getParam(req, 'trainNumber'));
    res.json({
      success: true,
      data: coaches.map((c) => ({
        coachNumber: c.coachNumber,
        classCode: c.classCode,
        className: c.className,
        totalUnits: c.totalUnits,
        availableUnits: c.availableUnits,
        fareInr: c.fareInr,
      })),
    });
  })
);

availabilityRouter.get(
  '/:trainNumber/:coachNumber',
  asyncHandler(async (req, res) => {
    const coach = await getRailwayProvider().getCoachAvailability(
      getParam(req, 'trainNumber'),
      getParam(req, 'coachNumber')
    );
    if (!coach) throw new NotFoundError(`Coach ${req.params.coachNumber}`);
    res.json({ success: true, data: coach });
  })
);
