import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import type { SearchParams, Train } from '@railgadi/shared';
import { createApp } from '../../server/src/app.js';
import { loadConfig } from '../../server/src/config.js';
import type { Config } from '../../server/src/config.js';
import { createLogger } from '../../server/src/logging/logger.js';
import { createMockProvider } from '../../server/src/providers/mockProvider.js';
import type { TrainProvider } from '../../server/src/providers/types.js';

// 10:00 IST on Sunday 2026-12-20. The Monday after is 2026-12-21.
const now = () => new Date('2026-12-20T04:30:00Z');
const MONDAY = '2026-12-21';
const TUESDAY = '2026-12-22';

function setup(options: { provider?: TrainProvider; config?: Partial<Config> } = {}) {
  const lines: string[] = [];
  const logger = createLogger('debug', {
    write: (line: string) => {
      lines.push(line);
    },
  });
  const config: Config = { ...loadConfig({ NODE_ENV: 'test' }), ...options.config };
  const app = createApp({
    config,
    logger,
    provider: options.provider ?? createMockProvider(),
    now,
  });
  return { app, lines };
}

function spyProvider(inner: TrainProvider = createMockProvider()) {
  const findTrains = vi.fn((params: SearchParams, signal?: AbortSignal) =>
    inner.findTrains(params, signal),
  );
  return { provider: { findTrains } satisfies TrainProvider, findTrains };
}

const query = (from: string, to: string, date: string) =>
  `/api/trains?from=${from}&to=${to}&date=${date}`;

describe('GET /api/trains', () => {
  it('returns normalised trains sorted by departure time', async () => {
    const { app } = setup();
    const response = await request(app).get(query('NDLS', 'BCT', MONDAY));

    expect(response.status).toBe(200);
    const trains = (response.body as { trains: Train[] }).trains;
    expect(trains.length).toBeGreaterThan(0);
    expect(trains[0]).toEqual(
      expect.objectContaining({
        number: expect.any(String),
        name: expect.any(String),
        type: expect.any(String),
        durationMinutes: expect.any(Number),
        from: { code: 'NDLS', departureTime: expect.any(String) },
        to: { code: 'BCT', arrivalTime: expect.any(String), dayOffset: expect.any(Number) },
      }),
    );
    const departures = trains.map((train) => train.from.departureTime);
    expect(departures).toEqual([...departures].sort());
  });

  it('hides trains that do not run on the weekday of the chosen date', async () => {
    const { app } = setup();
    const monday = (await request(app).get(query('NDLS', 'BCT', MONDAY))).body as {
      trains: Train[];
    };
    const tuesday = (await request(app).get(query('NDLS', 'BCT', TUESDAY))).body as {
      trains: Train[];
    };

    const mondayNumbers = monday.trains.map((train) => train.number);
    const tuesdayNumbers = tuesday.trains.map((train) => train.number);
    // 12925 runs Tue, Thu and Sat; 22209 runs Mon and Thu.
    expect(mondayNumbers).not.toContain('12925');
    expect(mondayNumbers).toContain('22209');
    expect(tuesdayNumbers).toContain('12925');
    expect(tuesdayNumbers).not.toContain('22209');
  });

  it('returns an empty list when no train connects the stations', async () => {
    const { app } = setup();
    const response = await request(app).get(query('NDLS', 'GHY', MONDAY));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ trains: [] });
  });

  it.each([
    ['same stations', query('NDLS', 'NDLS', MONDAY)],
    ['unknown station', query('NDLS', 'ZZZZ', MONDAY)],
    ['past date', query('NDLS', 'BCT', '2026-12-19')],
    ['impossible date', query('NDLS', 'BCT', '2026-02-31')],
    ['date too far ahead', query('NDLS', 'BCT', '2027-06-01')],
    ['missing parameters', '/api/trains'],
    ['repeated parameter', `/api/trains?from=NDLS&from=BCT&to=PUNE&date=${MONDAY}`],
  ])('rejects %s with a generic 400 and never calls the provider', async (_name, url) => {
    const { provider, findTrains } = spyProvider();
    const { app } = setup({ provider });
    const response = await request(app).get(url);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: { code: 'INVALID_REQUEST' } });
    expect(findTrains).not.toHaveBeenCalled();
  });

  it('returns a generic 502 and keeps provider details out of the response and logs', async () => {
    const provider: TrainProvider = {
      findTrains: () =>
        Promise.reject(new Error('secret-provider-detail https://internal.example')),
    };
    const { app, lines } = setup({ provider });
    const response = await request(app).get(query('NDLS', 'BCT', MONDAY));

    expect(response.status).toBe(502);
    expect(response.body).toEqual({ error: { code: 'UPSTREAM_ERROR' } });
    expect(JSON.stringify(response.body)).not.toContain('secret-provider-detail');
    const logged = lines.join('');
    expect(logged).not.toContain('secret-provider-detail');
    expect(logged).not.toContain('internal.example');
  });

  it('returns a generic 504 when the provider is too slow', async () => {
    const provider: TrainProvider = { findTrains: () => new Promise<Train[]>(() => undefined) };
    const { app } = setup({ provider, config: { providerTimeoutMs: 50 } });
    const response = await request(app).get(query('NDLS', 'BCT', MONDAY));

    expect(response.status).toBe(504);
    expect(response.body).toEqual({ error: { code: 'UPSTREAM_TIMEOUT' } });
  });

  it('returns a generic 502 when the provider returns unusable data', async () => {
    const provider = { findTrains: () => Promise.resolve('nonsense') } as unknown as TrainProvider;
    const { app } = setup({ provider });
    const response = await request(app).get(query('NDLS', 'BCT', MONDAY));
    expect(response.status).toBe(502);
  });

  it('answers a repeated search from the cache', async () => {
    const { provider, findTrains } = spyProvider();
    const { app } = setup({ provider });

    await request(app).get(query('NDLS', 'BCT', MONDAY));
    await request(app).get(query('NDLS', 'BCT', MONDAY));
    expect(findTrains).toHaveBeenCalledTimes(1);

    await request(app).get(query('NDLS', 'BCT', TUESDAY));
    expect(findTrains).toHaveBeenCalledTimes(2);
  });

  it('does not cache failures', async () => {
    const inner = createMockProvider();
    let calls = 0;
    const provider: TrainProvider = {
      findTrains: (params, signal) => {
        calls += 1;
        return calls === 1 ? Promise.reject(new Error('boom')) : inner.findTrains(params, signal);
      },
    };
    const { app } = setup({ provider });

    expect((await request(app).get(query('NDLS', 'BCT', MONDAY))).status).toBe(502);
    expect((await request(app).get(query('NDLS', 'BCT', MONDAY))).status).toBe(200);
  });

  it('shares one provider call between identical searches in flight', async () => {
    const inner = createMockProvider();
    const findTrains = vi.fn(
      (params: SearchParams, signal?: AbortSignal) =>
        new Promise<Train[]>((resolve) => {
          setTimeout(() => {
            void inner.findTrains(params, signal).then(resolve);
          }, 30);
        }),
    );
    const { app } = setup({ provider: { findTrains } });

    const [first, second] = await Promise.all([
      request(app).get(query('NDLS', 'BCT', MONDAY)),
      request(app).get(query('NDLS', 'BCT', MONDAY)),
    ]);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(findTrains).toHaveBeenCalledTimes(1);
  });

  it('rate-limits with a generic 429', async () => {
    const { app } = setup({ config: { rateLimitPerMinute: 2 } });
    const url = query('NDLS', 'BCT', MONDAY);

    expect((await request(app).get(url)).status).toBe(200);
    expect((await request(app).get(url)).status).toBe(200);
    const limited = await request(app).get(url);
    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({ error: { code: 'RATE_LIMITED' } });
  });

  it('logs the route template and status but not the search values', async () => {
    const { app, lines } = setup();
    await request(app).get(query('NDLS', 'BCT', MONDAY));

    const logged = lines.join('');
    expect(logged).toContain('/api/trains');
    expect(logged).not.toContain('NDLS');
    expect(logged).not.toContain('BCT');
    expect(logged).not.toContain(MONDAY);
  });
});

describe('server basics', () => {
  it('reports health and readiness', async () => {
    const { app } = setup();
    expect((await request(app).get('/healthz')).body).toEqual({ status: 'ok' });
    expect((await request(app).get('/readyz')).body).toEqual({ status: 'ready' });
  });

  it('answers unknown routes with a generic 404', async () => {
    const { app } = setup();
    for (const path of ['/api/unknown', '/nothing-here']) {
      const response = await request(app).get(path);
      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: { code: 'NOT_FOUND' } });
    }
  });

  it('sends security headers and hides the framework', async () => {
    const { app } = setup();
    const response = await request(app).get('/healthz');
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['content-security-policy']).toContain("default-src 'self'");
    expect(response.headers['x-request-id']).toBeDefined();
  });
});
