import type { Express } from 'express';

export function registerHealthRoutes(app: Express): void {
  app.get('/healthz', (_req, res) => {
    res.json({ status: 'ok' });
  });
  // Configuration is validated before the app is created, so a running app is ready.
  app.get('/readyz', (_req, res) => {
    res.json({ status: 'ready' });
  });
}
