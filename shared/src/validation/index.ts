import { MAX_ADVANCE_DAYS } from '../constants.js';
import { addDays, isValidCalendarDate, todayInKolkata } from '../dates/index.js';
import { stationSource } from '../stations/source.js';
import type { StationSource } from '../stations/source.js';
import type { SearchErrorCode, SearchFieldErrors, SearchParams } from '../types/index.js';

const STATION_CODE_PATTERN = /^[A-Z0-9]{2,5}$/;

export type SearchValidationResult =
  { ok: true; value: SearchParams } | { ok: false; errors: SearchFieldErrors };

export interface ValidateSearchOptions {
  /** The current time. Injectable so tests can fix the clock. */
  now?: Date;
  stations?: StationSource;
}

type FieldResult = { value: string } | { error: SearchErrorCode };

function isBlank(value: unknown): boolean {
  return (
    value === undefined || value === null || (typeof value === 'string' && value.trim() === '')
  );
}

function checkStation(value: unknown, stations: StationSource): FieldResult {
  if (isBlank(value)) {
    return { error: 'REQUIRED' };
  }
  if (typeof value !== 'string') {
    return { error: 'UNKNOWN_STATION' };
  }
  const code = value.trim().toUpperCase();
  if (!STATION_CODE_PATTERN.test(code) || !stations.getByCode(code)) {
    return { error: 'UNKNOWN_STATION' };
  }
  return { value: code };
}

function checkDate(value: unknown, now: Date): FieldResult {
  if (isBlank(value)) {
    return { error: 'REQUIRED' };
  }
  if (typeof value !== 'string' || !isValidCalendarDate(value.trim())) {
    return { error: 'INVALID_DATE' };
  }
  const date = value.trim();
  const today = todayInKolkata(now);
  if (date < today) {
    return { error: 'DATE_IN_PAST' };
  }
  if (date > addDays(today, MAX_ADVANCE_DAYS)) {
    return { error: 'DATE_TOO_FAR' };
  }
  return { value: date };
}

/**
 * Validates an untrusted search. Used by the client for early feedback and by the
 * server, which never trusts the client. All field errors are reported together.
 */
export function validateSearch(
  input: unknown,
  options: ValidateSearchOptions = {},
): SearchValidationResult {
  const { now = new Date(), stations = stationSource } = options;
  const source =
    typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};

  const from = checkStation(source['from'], stations);
  const to = checkStation(source['to'], stations);
  const date = checkDate(source['date'], now);

  const errors: SearchFieldErrors = {};
  if ('error' in from) {
    errors.from = from.error;
  }
  if ('error' in to) {
    errors.to = to.error;
  } else if ('value' in from && from.value === to.value) {
    errors.to = 'SAME_STATION';
  }
  if ('error' in date) {
    errors.date = date.error;
  }

  if ('error' in from || 'error' in to || 'error' in date || errors.to !== undefined) {
    return { ok: false, errors };
  }
  return { ok: true, value: { from: from.value, to: to.value, date: date.value } };
}
