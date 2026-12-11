import {
  stationSource,
  todayInKolkata,
  toApiDate,
  toDisplayDate,
  validateSearch,
} from '@railgadi/shared';
import type { SearchFieldErrors, SearchParams, Station } from '@railgadi/shared';

/** What the search form holds. Stations are chosen from the list, never free text. */
export interface FormValues {
  from: Station | null;
  to: Station | null;
  /** `dd/mm/yyyy` as typed or picked. May be empty or incomplete. */
  dateText: string;
}

export interface SearchState {
  values: FormValues;
  errors: SearchFieldErrors;
  /** Set only when the URL holds a complete, valid search. */
  params: SearchParams | null;
}

/** The value validateSearch sees for a date that is not a real `dd/mm/yyyy` date. */
const NOT_A_DATE = 'not-a-date';

export function defaultValues(now: Date = new Date()): FormValues {
  return { from: null, to: null, dateText: toDisplayDate(todayInKolkata(now)) };
}

export function valuesFromParams(params: SearchParams): FormValues {
  return {
    from: stationSource.getByCode(params.from) ?? null,
    to: stationSource.getByCode(params.to) ?? null,
    dateText: toDisplayDate(params.date),
  };
}

/** Converts form values to the input of the shared `validateSearch`. */
export function toSearchInput(values: FormValues): {
  from: string | undefined;
  to: string | undefined;
  date: string;
} {
  const text = values.dateText.trim();
  return {
    from: values.from?.code,
    to: values.to?.code,
    date: text === '' ? '' : (toApiDate(text) ?? NOT_A_DATE),
  };
}

export function urlFromParams(params: SearchParams): string {
  const query = new URLSearchParams({ from: params.from, to: params.to, date: params.date });
  return `?${query.toString()}`;
}

/**
 * Reads the page URL. With no search parameters the form starts empty with today's date.
 * With parameters, valid ones fill the form and invalid ones are flagged.
 */
export function stateFromUrl(search: string, now: Date = new Date()): SearchState {
  const query = new URLSearchParams(search);
  if (!query.has('from') && !query.has('to') && !query.has('date')) {
    return { values: defaultValues(now), errors: {}, params: null };
  }

  const raw = {
    from: query.get('from') ?? '',
    to: query.get('to') ?? '',
    date: query.get('date') ?? '',
  };
  const fromStation = stationSource.getByCode(raw.from.trim().toUpperCase()) ?? null;
  const toStation = stationSource.getByCode(raw.to.trim().toUpperCase()) ?? null;
  const dateText = toDisplayDateOrEmpty(raw.date.trim());

  const result = validateSearch(raw, { now });
  if (result.ok) {
    return { values: valuesFromParams(result.value), errors: {}, params: result.value };
  }
  return {
    values: { from: fromStation, to: toStation, dateText },
    errors: result.errors,
    params: null,
  };
}

function toDisplayDateOrEmpty(apiDate: string): string {
  try {
    return toDisplayDate(apiDate);
  } catch {
    return '';
  }
}
