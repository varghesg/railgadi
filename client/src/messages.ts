import { MAX_ADVANCE_DAYS } from '@railgadi/shared';
import type { DepartureBand, SearchErrorCode, TrainType } from '@railgadi/shared';

/** All user-facing text lives here so it can be reviewed against the Carbon content guidelines. */

export type FieldName = 'from' | 'to' | 'date';

export const fieldLabels: Record<FieldName, string> = {
  from: 'From station',
  to: 'To station',
  date: 'Journey date',
};

const STATION_REQUIRED = 'Select a station from the list';

const fieldErrorText: Record<FieldName, Record<SearchErrorCode, string>> = {
  from: {
    REQUIRED: STATION_REQUIRED,
    UNKNOWN_STATION: STATION_REQUIRED,
    SAME_STATION: 'Select a different station',
    INVALID_DATE: STATION_REQUIRED,
    DATE_IN_PAST: STATION_REQUIRED,
    DATE_TOO_FAR: STATION_REQUIRED,
  },
  to: {
    REQUIRED: STATION_REQUIRED,
    UNKNOWN_STATION: STATION_REQUIRED,
    SAME_STATION: 'Select a station different from the From station',
    INVALID_DATE: STATION_REQUIRED,
    DATE_IN_PAST: STATION_REQUIRED,
    DATE_TOO_FAR: STATION_REQUIRED,
  },
  date: {
    REQUIRED: 'Enter a journey date',
    UNKNOWN_STATION: 'Enter a journey date',
    SAME_STATION: 'Enter a journey date',
    INVALID_DATE: 'Enter a date as dd/mm/yyyy',
    DATE_IN_PAST: 'Select today or a later date',
    DATE_TOO_FAR: `Select a date within the next ${MAX_ADVANCE_DAYS} days`,
  },
};

export function fieldError(field: FieldName, code: SearchErrorCode): string {
  return fieldErrorText[field][code];
}

export const messages = {
  appName: 'railgadi',
  pageTitle: 'Trains between stations',
  pageIntro: 'Find the trains that run between two stations on a date.',
  searchButton: 'Search trains',
  searchingButton: 'Searching',
  swapLabel: 'Swap From and To stations',
  stationPlaceholder: 'Station name or code',
  datePlaceholder: 'dd/mm/yyyy',
  errorSummaryTitle: 'Check the search details',
  resultsHeading: (from: string, to: string, date: string): string =>
    `Trains from ${from} to ${to} on ${date}`,
  loading: 'Searching for trains',
  loadingResults: 'Loading trains',
  errorTitle: 'Could not load trains',
  errorBody: 'Something went wrong. Try again in a moment.',
  retry: 'Retry',
  emptyTitle: 'No trains found',
  emptyBody: 'Try different stations or another date.',
  noMatchTitle: 'No trains match the filters',
  noMatchBody: 'Remove a filter to see more trains.',
  clearFilters: 'Clear filters',
  filtersHeading: 'Filter trains',
  departureFilter: 'Departure time',
  typeFilter: 'Train type',
  noMatchStatus: 'No trains match the filters',
  trainsFound: (count: number): string => `${count} ${count === 1 ? 'train' : 'trains'} found`,
  trainsShown: (shown: number, total: number): string =>
    `${shown} of ${total} ${total === 1 ? 'train' : 'trains'} shown`,
  swapped: (from: string, to: string): string => `Stations swapped. From ${from}. To ${to}.`,
  departs: 'Departs',
  arrives: 'Arrives',
  duration: 'Duration',
  runsOn: 'Runs on',
  daily: 'Daily',
  nextDay: (days: number): string => `+${days} ${days === 1 ? 'day' : 'days'}`,
  trainNumberName: (number: string, name: string): string => `${number} ${name}`,
} as const;

export const bandLabels: Record<DepartureBand, string> = {
  BEFORE_6: 'Before 06:00',
  '6_TO_12': '06:00 to 11:59',
  '12_TO_18': '12:00 to 17:59',
  '18_OR_LATER': '18:00 or later',
};

export const typeLabels: Record<TrainType, string> = {
  RAJDHANI: 'Rajdhani',
  SHATABDI: 'Shatabdi',
  DURONTO: 'Duronto',
  SUPERFAST: 'Superfast',
  EXPRESS: 'Express',
  PASSENGER: 'Passenger',
};

export const weekdayLabels = {
  MON: 'Mon',
  TUE: 'Tue',
  WED: 'Wed',
  THU: 'Thu',
  FRI: 'Fri',
  SAT: 'Sat',
  SUN: 'Sun',
} as const;
