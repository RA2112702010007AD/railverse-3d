import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';

export class RateLimitError extends AppError {
  constructor(retryAfterSeconds: number) {
    super(
      `Too many requests. Please retry after ${retryAfterSeconds} seconds.`,
      429,
      'RATE_LIMITED',
      { retryAfterSeconds }
    );
  }
}

interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  keyPrefix?: string;
  skipInTest?: boolean;
}

/**
 * Sliding-window in-memory rate limiter for API protection (general, auth, and booking endpoints).
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const buckets = new Map<string, Bucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (options.skipInTest && process.env.NODE_ENV === 'test') {
      next();
      return;
    }

    const clientIp =
      req.ip || req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || 'unknown';
    const key = `${options.keyPrefix ?? 'global'}:${clientIp}`;
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, options.maxRequests - 1)));
      next();
      return;
    }

    existing.count += 1;
    const remaining = Math.max(0, options.maxRequests - existing.count);
    res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (existing.count > options.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      next(new RateLimitError(retryAfterSeconds));
      return;
    }

    next();
  };
}
