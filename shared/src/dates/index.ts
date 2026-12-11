import { TIME_ZONE } from '../constants.js';
import type { ApiDate, Weekday } from '../types/index.js';

const API_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DISPLAY_DATE_PATTERN = /^(\d{2})\/(\d{2})\/(\d{4})$/;

// Index matches Date#getUTCDay(): 0 is Sunday.
const WEEKDAY_BY_UTC_DAY: readonly Weekday[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const kolkataDateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function parseApiDate(value: string): { year: number; month: number; day: number } | null {
  const match = API_DATE_PATTERN.exec(value);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return null;
  }
  return { year, month, day };
}

/** Today's calendar date in `Asia/Kolkata`, whatever the time zone of the runtime. */
export function todayInKolkata(now: Date = new Date()): ApiDate {
  const parts = kolkataDateFormat.formatToParts(now);
  const part = (type: string): string => parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** True only for real calendar dates in `yyyy-mm-dd` form. Rejects values such as 2026-02-31. */
export function isValidCalendarDate(value: string): boolean {
  return parseApiDate(value) !== null;
}

/** Adds (or subtracts) whole calendar days to a `yyyy-mm-dd` date. Throws on an invalid date. */
export function addDays(value: ApiDate, days: number): ApiDate {
  const parsed = parseApiDate(value);
  if (!parsed) {
    throw new RangeError('Invalid calendar date');
  }
  const shifted = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + days));
  return `${pad(shifted.getUTCFullYear(), 4)}-${pad(shifted.getUTCMonth() + 1, 2)}-${pad(shifted.getUTCDate(), 2)}`;
}

/** Weekday of a calendar date, independent of the runtime time zone. Throws on an invalid date. */
export function weekdayOf(value: ApiDate): Weekday {
  const parsed = parseApiDate(value);
  if (!parsed) {
    throw new RangeError('Invalid calendar date');
  }
  const day = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay();
  return WEEKDAY_BY_UTC_DAY[day] as Weekday;
}

/** `yyyy-mm-dd` to `dd/mm/yyyy`. Throws on an invalid date. */
export function toDisplayDate(value: ApiDate): string {
  const parsed = parseApiDate(value);
  if (!parsed) {
    throw new RangeError('Invalid calendar date');
  }
  return `${pad(parsed.day, 2)}/${pad(parsed.month, 2)}/${pad(parsed.year, 4)}`;
}

/** `dd/mm/yyyy` to `yyyy-mm-dd`. Returns null when the text is not a real calendar date. */
export function toApiDate(display: string): ApiDate | null {
  const match = DISPLAY_DATE_PATTERN.exec(display);
  if (!match) {
    return null;
  }
  const value = `${match[3]}-${match[2]}-${match[1]}`;
  return isValidCalendarDate(value) ? value : null;
}
