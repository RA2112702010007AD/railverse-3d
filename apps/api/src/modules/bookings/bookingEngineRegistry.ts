import { isDatabaseConnected, prisma } from '../../config/database.js';
import { getRailwayProvider } from '../../providers/ProviderRegistry.js';
import { BookingEngineService } from './booking.engine.js';
import { InMemoryTransactionalBookingRepository } from './inMemoryBooking.repository.js';
import { PrismaBookingRepository } from './prismaBooking.repository.js';

let prismaEngine: BookingEngineService | null = null;
let fallbackEngine: BookingEngineService | null = null;

/**
 * Returns the active transactional BookingEngineService:
 * - Uses PostgreSQL PrismaBookingRepository when database connectivity is active.
 * - Falls back to InMemoryTransactionalBookingRepository cleanly in demo offline mode.
 */
export function getBookingEngine(): BookingEngineService {
  const provider = getRailwayProvider();

  if (isDatabaseConnected()) {
    if (!prismaEngine) {
      prismaEngine = new BookingEngineService(provider, new PrismaBookingRepository(prisma));
    }
    return prismaEngine;
  }

  if (!fallbackEngine) {
    fallbackEngine = new BookingEngineService(
      provider,
      new InMemoryTransactionalBookingRepository(provider)
    );
  }
  return fallbackEngine;
}
