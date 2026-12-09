import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { checkDatabaseHealth } from './config/database.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createRateLimiter } from './middleware/rateLimit.js';
import { requestContext } from './middleware/requestContext.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { availabilityRouter } from './modules/availability/availability.routes.js';
import { berthsRouter } from './modules/berths/berths.routes.js';
import { bookingsRouter } from './modules/bookings/bookings.routes.js';
import { cancellationsRouter } from './modules/cancellations/cancellations.routes.js';
import { coachesRouter } from './modules/coaches/coaches.routes.js';
import { faresRouter } from './modules/fares/fares.routes.js';
import { notificationsRouter } from './modules/notifications/notifications.routes.js';
import { paymentsRouter } from './modules/payments/payments.routes.js';
import { routesRouter } from './modules/routes/routes.routes.js';
import { stationsRouter } from './modules/stations/stations.routes.js';
import { trainsRouter } from './modules/trains/trains.routes.js';
import { userRouter } from './modules/user/user.routes.js';
import { getPaymentProvider, getRailwayProvider } from './providers/ProviderRegistry.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(requestContext);

  const v1 = express.Router();

  const generalLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 240,
    keyPrefix: 'api-v1',
    skipInTest: true,
  });
  const authLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 30,
    keyPrefix: 'auth',
    skipInTest: true,
  });
  const bookingLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 60,
    keyPrefix: 'bookings',
    skipInTest: true,
  });

  v1.use(generalLimiter);

  v1.get('/health', async (_req, res) => {
    const database = await checkDatabaseHealth();
    res.json({
      success: true,
      data: {
        status: 'ok',
        service: 'railverse-api',
        version: 'v1',
        database,
        providers: {
          railway: getRailwayProvider().providerName,
          payment: getPaymentProvider().providerName,
        },
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
      },
    });
  });

  v1.get('/health/live', (_req, res) => {
    res.json({ success: true, data: { status: 'alive' } });
  });

  v1.get('/health/ready', async (_req, res) => {
    const database = await checkDatabaseHealth();
    const ready = database === 'connected' || env.ALLOW_DEMO_DB_FALLBACK;
    res.status(ready ? 200 : 503).json({
      success: ready,
      data: { status: ready ? 'ready' : 'not_ready', database },
    });
  });

  v1.use('/auth', authLimiter, authRouter);
  v1.use('/stations', stationsRouter);
  v1.use('/trains', trainsRouter);
  v1.use('/routes', routesRouter);
  v1.use('/availability', availabilityRouter);
  v1.use('/fares', faresRouter);
  v1.use('/coaches', coachesRouter);
  v1.use('/berths', berthsRouter);
  v1.use('/bookings', bookingLimiter, bookingsRouter);
  v1.use('/payments', paymentsRouter);
  v1.use('/cancellations', cancellationsRouter);
  v1.use('/notifications', notificationsRouter);
  v1.use('/admin', adminRouter);
  v1.use('/user', userRouter);

  app.use('/api/v1', v1);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
