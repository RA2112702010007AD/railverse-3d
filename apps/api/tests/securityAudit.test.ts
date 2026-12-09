import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { createRateLimiter } from '../src/middleware/rateLimit.js';

describe('Security Hardening: Rate Limiting & Error Handling', () => {
  it('enforces sliding-window rate limits with X-RateLimit headers and 429 JSON error envelope', async () => {
    const app = express();
    app.use(
      '/limited',
      createRateLimiter({
        windowMs: 60_000,
        maxRequests: 3,
        keyPrefix: 'unit-test',
        skipInTest: false,
      }),
      (_req, res) => {
        res.json({ success: true });
      }
    );
    app.use(errorHandler);

    for (let i = 0; i < 3; i += 1) {
      const ok = await request(app).get('/limited');
      expect(ok.status).toBe(200);
      expect(ok.headers['x-ratelimit-limit']).toBe('3');
    }

    const blocked = await request(app).get('/limited');
    expect(blocked.status).toBe(429);
    expect(blocked.body.success).toBe(false);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(blocked.headers['retry-after']).toBeDefined();
  });
});
