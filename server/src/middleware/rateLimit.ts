import { rateLimit } from 'express-rate-limit';
import type { RequestHandler } from 'express';
import type { ApiError } from '@railgadi/shared';

const body: ApiError = { error: { code: 'RATE_LIMITED' } };

/** Limits requests per client address within a one-minute window. */
export function apiRateLimit(limitPerMinute: number): RequestHandler {
  return rateLimit({
    windowMs: 60_000,
    limit: limitPerMinute,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json(body);
    },
  });
}
