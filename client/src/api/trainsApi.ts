import { TRAINS_API_PATH, TRAIN_TYPES, WEEKDAYS } from '@railgadi/shared';
import type { SearchParams, Train, TrainType, Weekday } from '@railgadi/shared';

/** Thrown for every failed search. It carries no server text, by design. */
export class TrainsApiError extends Error {
  constructor() {
    super('Train search failed');
    this.name = 'TrainsApiError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isTrain(value: unknown): value is Train {
  if (!isRecord(value)) {
    return false;
  }
  const { from, to, runsOn } = value;
  return (
    typeof value['number'] === 'string' &&
    typeof value['name'] === 'string' &&
    TRAIN_TYPES.includes(value['type'] as TrainType) &&
    typeof value['durationMinutes'] === 'number' &&
    isRecord(from) &&
    typeof from['code'] === 'string' &&
    typeof from['departureTime'] === 'string' &&
    isRecord(to) &&
    typeof to['code'] === 'string' &&
    typeof to['arrivalTime'] === 'string' &&
    typeof to['dayOffset'] === 'number' &&
    Array.isArray(runsOn) &&
    runsOn.every((day) => WEEKDAYS.includes(day as Weekday))
  );
}

/** Asks the server for the trains on a search. Any failure becomes a generic `TrainsApiError`. */
export async function fetchTrains(params: SearchParams, signal: AbortSignal): Promise<Train[]> {
  const query = new URLSearchParams({ from: params.from, to: params.to, date: params.date });
  const response = await fetch(`${TRAINS_API_PATH}?${query.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (response.status !== 200) {
    throw new TrainsApiError();
  }
  const body: unknown = await response.json();
  if (!isRecord(body) || !Array.isArray(body['trains']) || !body['trains'].every(isTrain)) {
    throw new TrainsApiError();
  }
  return body['trains'];
}
