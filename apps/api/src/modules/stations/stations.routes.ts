import { Router } from 'express';
import { getRailwayProvider } from '../../providers/ProviderRegistry.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const stationsRouter = Router();

stationsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q : undefined;
    const stations = await getRailwayProvider().getStations(query);
    res.json({ success: true, data: stations });
  })
);
