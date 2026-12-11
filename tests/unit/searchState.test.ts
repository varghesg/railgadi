import { addDays, toDisplayDate, todayInKolkata } from '@railgadi/shared';
import { describe, expect, it } from 'vitest';
import {
  defaultValues,
  stateFromUrl,
  toSearchInput,
  urlFromParams,
  valuesFromParams,
} from '../../client/src/features/search/searchState';

const today = todayInKolkata();
const soon = addDays(today, 5);

describe('stateFromUrl', () => {
  it('starts with an empty form and today when the URL has no search', () => {
    const state = stateFromUrl('');
    expect(state.params).toBeNull();
    expect(state.errors).toEqual({});
    expect(state.values.from).toBeNull();
    expect(state.values.to).toBeNull();
    expect(state.values.dateText).toBe(toDisplayDate(today));
  });

  it('turns a valid URL into a search and fills the form', () => {
    const state = stateFromUrl(`?from=NDLS&to=BCT&date=${soon}`);
    expect(state.params).toEqual({ from: 'NDLS', to: 'BCT', date: soon });
    expect(state.values.from?.code).toBe('NDLS');
    expect(state.values.to?.code).toBe('BCT');
    expect(state.values.dateText).toBe(toDisplayDate(soon));
    expect(state.errors).toEqual({});
  });

  it('accepts lower-case codes', () => {
    expect(stateFromUrl(`?from=ndls&to=bct&date=${soon}`).params).toEqual({
      from: 'NDLS',
      to: 'BCT',
      date: soon,
    });
  });

  it('fills what is valid and flags the rest, without a search', () => {
    const state = stateFromUrl(`?from=NDLS&to=NOPE&date=2020-01-01`);
    expect(state.params).toBeNull();
    expect(state.values.from?.code).toBe('NDLS');
    expect(state.values.to).toBeNull();
    expect(state.errors).toEqual({ to: 'UNKNOWN_STATION', date: 'DATE_IN_PAST' });
  });

  it('flags missing parameters', () => {
    const state = stateFromUrl('?from=NDLS');
    expect(state.params).toBeNull();
    expect(state.errors).toEqual({ to: 'REQUIRED', date: 'REQUIRED' });
  });

  it('flags the same station in both fields', () => {
    const state = stateFromUrl(`?from=NDLS&to=NDLS&date=${soon}`);
    expect(state.params).toBeNull();
    expect(state.errors).toEqual({ to: 'SAME_STATION' });
  });

  it('flags an impossible date and leaves the date box empty', () => {
    const state = stateFromUrl('?from=NDLS&to=BCT&date=2026-02-31');
    expect(state.params).toBeNull();
    expect(state.errors).toEqual({ date: 'INVALID_DATE' });
    expect(state.values.dateText).toBe('');
  });
});

describe('toSearchInput', () => {
  it('converts the display date to the API date', () => {
    const values = valuesFromParams({ from: 'NDLS', to: 'BCT', date: soon });
    expect(toSearchInput(values)).toEqual({ from: 'NDLS', to: 'BCT', date: soon });
  });

  it('keeps an empty date empty and marks an unreadable date as invalid', () => {
    expect(toSearchInput({ ...defaultValues(), dateText: '' }).date).toBe('');
    expect(toSearchInput({ ...defaultValues(), dateText: '1/2' }).date).not.toBe('');
  });

  it('has no station codes when no station is chosen', () => {
    const input = toSearchInput(defaultValues());
    expect(input.from).toBeUndefined();
    expect(input.to).toBeUndefined();
  });
});

describe('urlFromParams', () => {
  it('builds the page query string', () => {
    expect(urlFromParams({ from: 'NDLS', to: 'BCT', date: '2026-12-20' })).toBe(
      '?from=NDLS&to=BCT&date=2026-12-20',
    );
  });
});
