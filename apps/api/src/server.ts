import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

async function bootstrap() {
  await connectDatabase();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, apiBase: `http://localhost:${env.PORT}/api/v1` },
      'RAILVERSE 3D API server started'
    );
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down RAILVERSE 3D API server');
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error({ err }, 'Failed to start RAILVERSE 3D API server');
  process.exit(1);
});
