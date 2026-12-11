/** Station code such as "NDLS". Two to five upper-case letters or digits. */
export type StationCode = string;

/** Calendar date as `yyyy-mm-dd`. Dates are plain strings, never time-zone dependent. */
export type ApiDate = string;

export interface Station {
  code: StationCode;
  name: string;
  state: string;
}

export const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const TRAIN_TYPES = [
  'RAJDHANI',
  'SHATABDI',
  'DURONTO',
  'SUPERFAST',
  'EXPRESS',
  'PASSENGER',
] as const;
export type TrainType = (typeof TRAIN_TYPES)[number];

export interface SearchParams {
  from: StationCode;
  to: StationCode;
  date: ApiDate;
}

export interface Train {
  number: string;
  name: string;
  type: TrainType;
  from: {
    code: StationCode;
    /** `HH:mm`, 24-hour, local time. */
    departureTime: string;
  };
  to: {
    code: StationCode;
    /** `HH:mm`, 24-hour, local time. */
    arrivalTime: string;
    /** Calendar days after the departure day on which the train arrives. */
    dayOffset: number;
  };
  durationMinutes: number;
  /** Weekdays on which the train departs from the `from` station. */
  runsOn: Weekday[];
}

export interface TrainsResponse {
  trains: Train[];
}

export const API_ERROR_CODES = [
  'INVALID_REQUEST',
  'RATE_LIMITED',
  'UPSTREAM_ERROR',
  'UPSTREAM_TIMEOUT',
  'NOT_FOUND',
  'INTERNAL_ERROR',
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiError {
  error: { code: ApiErrorCode };
}

export const DEPARTURE_BANDS = ['BEFORE_6', '6_TO_12', '12_TO_18', '18_OR_LATER'] as const;
export type DepartureBand = (typeof DEPARTURE_BANDS)[number];

export interface TrainFilters {
  bands: DepartureBand[];
  types: TrainType[];
}

export const SEARCH_ERROR_CODES = [
  'REQUIRED',
  'UNKNOWN_STATION',
  'SAME_STATION',
  'INVALID_DATE',
  'DATE_IN_PAST',
  'DATE_TOO_FAR',
] as const;
export type SearchErrorCode = (typeof SEARCH_ERROR_CODES)[number];

export interface SearchFieldErrors {
  from?: SearchErrorCode;
  to?: SearchErrorCode;
  date?: SearchErrorCode;
}
