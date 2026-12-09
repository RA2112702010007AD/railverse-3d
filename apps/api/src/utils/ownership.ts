import type { Request } from 'express';
import { ForbiddenError } from '../errors/AppError.js';

export const GUEST_DEMO_USER_ID = 'usr-demo-traveler';

/**
 * Ensures callers may only inspect or mutate their own booking/payment/cancellation records
 * unless authenticated with server-verified ADMIN role.
 */
export function assertRecordOwnership(req: Request, ownerUserId: string): void {
  if (req.user) {
    if (req.user.role === 'ADMIN') return;
    if (req.user.userId !== ownerUserId) {
      throw new ForbiddenError('Access denied: you can only access your own records');
    }
    return;
  }

  if (ownerUserId !== GUEST_DEMO_USER_ID) {
    throw new ForbiddenError('Authentication required to access private traveler records');
  }
}
