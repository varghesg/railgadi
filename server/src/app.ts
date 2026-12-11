import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import type { Express, RequestHandler } from 'express';
import helmet from 'helmet';
import type { ApiError } from '@railgadi/shared';
import type { Config } from './config.js';
import type { Logger } from './logging/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiRateLimit } from './middleware/rateLimit.js';
import { requestId } from './middleware/requestId.js';
import { requestLogger } from './middleware/requestLogger.js';
import type { TrainProvider } from './providers/types.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerTrainsRoute } from './routes/trains.js';
import { createTrainService } from './services/trainService.js';

export interface AppDependencies {
  config: Config;
  logger: Logger;
  provider: TrainProvider;
  /** Current time. Injectable for tests. */
  now?: () => Date;
}

const notFoundBody: ApiError = { error: { code: 'NOT_FOUND' } };

function securityHeaders(production: boolean): RequestHandler {
  return helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        // Upgrading to HTTPS only makes sense when the app is served over HTTPS.
        'upgrade-insecure-requests': production ? [] : null,
      },
    },
    strictTransportSecurity: production,
  });
}

export function createApp(deps: AppDependencies): Express {
  const { config, logger, provider, now } = deps;
  const app = express();

  app.set('trust proxy', config.trustProxy);
  app.disable('x-powered-by');

  app.use(requestId);
  app.use(securityHeaders(config.nodeEnv === 'production'));
  app.use(requestLogger(logger));

  registerHealthRoutes(app);

  app.use('/api', apiRateLimit(config.rateLimitPerMinute));
  const service = createTrainService({
    provider,
    cacheTtlMs: config.cacheTtlSeconds * 1000,
    cacheMaxEntries: config.cacheMaxEntries,
    providerTimeoutMs: config.providerTimeoutMs,
  });
  registerTrainsRoute(app, { service, ...(now ? { now } : {}) });

  app.use('/api', (_req, res) => {
    res.status(404).json(notFoundBody);
  });

  const clientDir = config.clientDir;
  if (clientDir !== undefined && existsSync(join(clientDir, 'index.html'))) {
    app.use(express.static(clientDir, { index: false }));
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      res.sendFile('index.html', { root: clientDir });
    });
  }

  app.use((_req, res) => {
    res.status(404).json(notFoundBody);
  });
  app.use(errorHandler(logger));

  return app;
}
