import { Router } from 'express';
import { getRailwayProvider } from '../../providers/ProviderRegistry.js';
import { asyncHandler, getParam } from '../../utils/asyncHandler.js';

export const routesRouter = Router();

routesRouter.get(
  '/:trainNumber',
  asyncHandler(async (req, res) => {
    const stops = await getRailwayProvider().getRouteStops(getParam(req, 'trainNumber'));
    res.json({ success: true, data: stops });
  })
);
