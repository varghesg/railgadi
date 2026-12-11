import { weekdayOf } from '@railgadi/shared';
import type { SearchParams, Train } from '@railgadi/shared';
import { UpstreamError, UpstreamTimeoutError } from '../providers/types.js';
import type { TrainProvider } from '../providers/types.js';
import { TtlCache } from './cache.js';

export interface TrainService {
  search(params: SearchParams): Promise<Train[]>;
}

export interface TrainServiceOptions {
  provider: TrainProvider;
  cacheTtlMs: number;
  cacheMaxEntries: number;
  providerTimeoutMs: number;
  now?: () => number;
}

function byDeparture(a: Train, b: Train): number {
  return (
    a.from.departureTime.localeCompare(b.from.departureTime) || a.number.localeCompare(b.number)
  );
}

export function createTrainService(options: TrainServiceOptions): TrainService {
  const { provider, providerTimeoutMs } = options;
  const cache = new TtlCache<Train[]>({
    ttlMs: options.cacheTtlMs,
    maxEntries: options.cacheMaxEntries,
    ...(options.now ? { now: options.now } : {}),
  });
  const inFlight = new Map<string, Promise<Train[]>>();

  async function callProvider(params: SearchParams): Promise<Train[]> {
    const controller = new AbortController();
    const timeout = new Promise<never>((_resolve, reject) => {
      controller.signal.addEventListener('abort', () => reject(new UpstreamTimeoutError()), {
        once: true,
      });
    });
    const timer = setTimeout(() => controller.abort(), providerTimeoutMs);
    try {
      const trains = await Promise.race([provider.findTrains(params, controller.signal), timeout]);
      if (!Array.isArray(trains)) {
        throw new UpstreamError();
      }
      return trains;
    } catch (error) {
      if (error instanceof UpstreamTimeoutError || error instanceof UpstreamError) {
        throw error;
      }
      // Original provider messages are discarded here.
      throw new UpstreamError();
    } finally {
      clearTimeout(timer);
    }
  }

  async function load(params: SearchParams): Promise<Train[]> {
    const weekday = weekdayOf(params.date);
    const trains = await callProvider(params);
    return trains.filter((train) => train.runsOn.includes(weekday)).sort(byDeparture);
  }

  return {
    async search(params) {
      const key = `${params.from}|${params.to}|${params.date}`;
      const cached = cache.get(key);
      if (cached) {
        return cached;
      }
      const pending = inFlight.get(key);
      if (pending) {
        return pending;
      }
      const request = load(params)
        .then((trains) => {
          cache.set(key, trains);
          return trains;
        })
        .finally(() => {
          inFlight.delete(key);
        });
      inFlight.set(key, request);
      return request;
    },
  };
}
