import { describe, expect, it } from 'vitest';
import {
  addDays,
  isValidCalendarDate,
  toApiDate,
  toDisplayDate,
  todayInKolkata,
  weekdayOf,
} from '@railgadi/shared';

describe('todayInKolkata', () => {
  it('uses the Asia/Kolkata date just before midnight there', () => {
    // 18:29 UTC is 23:59 IST on the same calendar day.
    expect(todayInKolkata(new Date('2026-12-20T18:29:00Z'))).toBe('2026-12-20');
  });

  it('moves to the next day at midnight in Asia/Kolkata', () => {
    // 18:30 UTC is 00:00 IST on the next calendar day.
    expect(todayInKolkata(new Date('2026-12-20T18:30:00Z'))).toBe('2026-12-21');
  });

  it('handles a year boundary', () => {
    expect(todayInKolkata(new Date('2026-12-31T20:00:00Z'))).toBe('2027-01-01');
  });
});

describe('isValidCalendarDate', () => {
  it.each(['2026-12-20', '2028-02-29', '2026-01-31'])('accepts %s', (value) => {
    expect(isValidCalendarDate(value)).toBe(true);
  });

  it.each(['2026-02-31', '2027-02-29', '2026-13-01', '2026-00-10', '2026-12-00', '20-12-2026', ''])(
    'rejects %s',
    (value) => {
      expect(isValidCalendarDate(value)).toBe(false);
    },
  );
});

describe('addDays and weekdayOf', () => {
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('gives the weekday of a calendar date', () => {
    expect(weekdayOf('2026-12-20')).toBe('SUN');
    expect(weekdayOf('2026-12-21')).toBe('MON');
  });

  it('throws on an invalid date', () => {
    expect(() => addDays('2026-02-31', 1)).toThrow(RangeError);
    expect(() => weekdayOf('nope')).toThrow(RangeError);
  });
});

describe('display and API date conversion', () => {
  it('round-trips', () => {
    expect(toDisplayDate('2026-12-05')).toBe('05/12/2026');
    expect(toApiDate('05/12/2026')).toBe('2026-12-05');
    expect(toApiDate(toDisplayDate('2028-02-29'))).toBe('2028-02-29');
  });

  it('returns null for text that is not a real display date', () => {
    expect(toApiDate('31/02/2026')).toBeNull();
    expect(toApiDate('2026-12-05')).toBeNull();
    expect(toApiDate('5/12/2026')).toBeNull();
  });
});
