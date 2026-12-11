import { describe, expect, it } from 'vitest';
import { MAX_ADVANCE_DAYS, addDays, validateSearch } from '@railgadi/shared';

// 10:00 IST on 2026-12-20.
const now = new Date('2026-12-20T04:30:00Z');
const today = '2026-12-20';

describe('validateSearch', () => {
  it('accepts a valid search', () => {
    expect(validateSearch({ from: 'NDLS', to: 'BCT', date: today }, { now })).toEqual({
      ok: true,
      value: { from: 'NDLS', to: 'BCT', date: today },
    });
  });

  it('accepts lower-case codes and normalises them', () => {
    const result = validateSearch({ from: ' ndls ', to: 'bct', date: today }, { now });
    expect(result).toEqual({ ok: true, value: { from: 'NDLS', to: 'BCT', date: today } });
  });

  it('accepts the last allowed day and rejects the day after', () => {
    const last = addDays(today, MAX_ADVANCE_DAYS);
    expect(validateSearch({ from: 'NDLS', to: 'BCT', date: last }, { now }).ok).toBe(true);
    expect(validateSearch({ from: 'NDLS', to: 'BCT', date: addDays(last, 1) }, { now })).toEqual({
      ok: false,
      errors: { date: 'DATE_TOO_FAR' },
    });
  });

  it('rejects the same From and To station on the To field', () => {
    expect(validateSearch({ from: 'NDLS', to: 'ndls', date: today }, { now })).toEqual({
      ok: false,
      errors: { to: 'SAME_STATION' },
    });
  });

  it('rejects unknown station codes', () => {
    expect(validateSearch({ from: 'ZZZZ', to: 'BCT', date: today }, { now })).toEqual({
      ok: false,
      errors: { from: 'UNKNOWN_STATION' },
    });
  });

  it('rejects values that are not strings', () => {
    expect(validateSearch({ from: ['NDLS', 'BCT'], to: 5, date: {} }, { now })).toEqual({
      ok: false,
      errors: { from: 'UNKNOWN_STATION', to: 'UNKNOWN_STATION', date: 'INVALID_DATE' },
    });
  });

  it('rejects a date in the past', () => {
    expect(validateSearch({ from: 'NDLS', to: 'BCT', date: '2026-12-19' }, { now })).toEqual({
      ok: false,
      errors: { date: 'DATE_IN_PAST' },
    });
  });

  it.each(['2026-02-31', '31/12/2026', 'tomorrow', '2026-12-2'])(
    'rejects the malformed or impossible date %s',
    (date) => {
      expect(validateSearch({ from: 'NDLS', to: 'BCT', date }, { now })).toEqual({
        ok: false,
        errors: { date: 'INVALID_DATE' },
      });
    },
  );

  it('reports every missing field at once', () => {
    expect(validateSearch(undefined, { now })).toEqual({
      ok: false,
      errors: { from: 'REQUIRED', to: 'REQUIRED', date: 'REQUIRED' },
    });
  });

  it('uses the Asia/Kolkata date around midnight', () => {
    // 18:31 UTC on the 20th is already the 21st in India, so the 20th is in the past.
    const afterMidnight = new Date('2026-12-20T18:31:00Z');
    expect(
      validateSearch({ from: 'NDLS', to: 'BCT', date: '2026-12-20' }, { now: afterMidnight }),
    ).toEqual({
      ok: false,
      errors: { date: 'DATE_IN_PAST' },
    });
  });
});
