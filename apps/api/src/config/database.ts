import { PrismaClient } from '@prisma/client';
import { env } from './env.js';
import { logger } from './logger.js';

export const prisma = new PrismaClient({
  datasources: {
    db: {
      url: env.DATABASE_URL,
    },
  },
  log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

let dbConnected = false;

export async function connectDatabase(): Promise<boolean> {
  try {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    dbConnected = true;
    logger.info('PostgreSQL database connected via Prisma');
    return true;
  } catch (err) {
    dbConnected = false;
    if (env.NODE_ENV === 'production' || !env.ALLOW_DEMO_DB_FALLBACK) {
      logger.error({ err }, 'PostgreSQL connection failed and fallback is disabled');
      throw err;
    }
    logger.warn(
      { reason: err instanceof Error ? err.message : 'Unknown DB error' },
      'PostgreSQL unreachable — running in DemoRailwayProvider fallback mode'
    );
    return false;
  }
}

export function isDatabaseConnected(): boolean {
  return dbConnected;
}

export async function checkDatabaseHealth(): Promise<'connected' | 'fallback'> {
  if (!dbConnected) return 'fallback';
  try {
    await prisma.$queryRaw`SELECT 1`;
    return 'connected';
  } catch {
    dbConnected = false;
    return 'fallback';
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (dbConnected) {
    await prisma.$disconnect();
    dbConnected = false;
  }
}
