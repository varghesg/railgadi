import type { RequestHandler } from 'express';
import type { Logger } from '../logging/logger.js';
import { requestIdOf } from './requestId.js';

/** Logs one line per request: id, method, route template, status and duration. */
export function requestLogger(logger: Logger): RequestHandler {
  return (req, res, next) => {
    const started = process.hrtime.bigint();
    res.on('finish', () => {
      const durationMs = Number((process.hrtime.bigint() - started) / 1_000_000n);
      const route = req.route as { path?: unknown } | undefined;
      logger.info(
        {
          requestId: requestIdOf(res.locals),
          method: req.method,
          route: typeof route?.path === 'string' ? `${req.baseUrl}${route.path}` : 'unmatched',
          status: res.statusCode,
          durationMs,
        },
        'request',
      );
    });
    next();
  };
}
