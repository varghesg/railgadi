import { TRAINS_API_PATH, validateSearch } from '@railgadi/shared';
import type { ApiError, TrainsResponse } from '@railgadi/shared';
import type { Express } from 'express';
import type { TrainService } from '../services/trainService.js';

export interface TrainsRouteOptions {
  service: TrainService;
  /** Current time. Injectable for tests. */
  now?: () => Date;
}

export function registerTrainsRoute(app: Express, options: TrainsRouteOptions): void {
  const { service, now = () => new Date() } = options;

  app.get(TRAINS_API_PATH, async (req, res) => {
    // Repeated parameters arrive as arrays and fail validation.
    const result = validateSearch(
      { from: req.query['from'], to: req.query['to'], date: req.query['date'] },
      { now: now() },
    );
    if (!result.ok) {
      const body: ApiError = { error: { code: 'INVALID_REQUEST' } };
      res.status(400).json(body);
      return;
    }

    const trains = await service.search(result.value);
    const body: TrainsResponse = { trains };
    res.set('Cache-Control', 'private, max-age=60');
    res.json(body);
  });
}
