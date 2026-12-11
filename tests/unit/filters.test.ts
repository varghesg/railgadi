import { describe, expect, it } from 'vitest';
import { applyFilters, availableTypes, bandOf, hasActiveFilters } from '@railgadi/shared';
import type { TrainType } from '@railgadi/shared';

function train(type: TrainType, departureTime: string) {
  return { type, from: { departureTime } };
}

describe('bandOf', () => {
  it.each([
    ['00:00', 'BEFORE_6'],
    ['05:59', 'BEFORE_6'],
    ['06:00', '6_TO_12'],
    ['11:59', '6_TO_12'],
    ['12:00', '12_TO_18'],
    ['17:59', '12_TO_18'],
    ['18:00', '18_OR_LATER'],
    ['23:59', '18_OR_LATER'],
  ] as const)('puts %s in %s', (time, band) => {
    expect(bandOf(time)).toBe(band);
  });
});

describe('applyFilters', () => {
  const trains = [
    train('RAJDHANI', '05:30'),
    train('EXPRESS', '07:15'),
    train('RAJDHANI', '13:00'),
    train('SHATABDI', '19:45'),
  ];

  it('keeps everything when nothing is selected', () => {
    expect(applyFilters(trains, { bands: [], types: [] })).toEqual(trains);
  });

  it('filters by one or several bands', () => {
    expect(applyFilters(trains, { bands: ['BEFORE_6'], types: [] })).toEqual([trains[0]]);
    expect(applyFilters(trains, { bands: ['BEFORE_6', '18_OR_LATER'], types: [] })).toEqual([
      trains[0],
      trains[3],
    ]);
  });

  it('filters by train type', () => {
    expect(applyFilters(trains, { bands: [], types: ['RAJDHANI'] })).toEqual([
      trains[0],
      trains[2],
    ]);
  });

  it('requires both a selected band and a selected type', () => {
    expect(applyFilters(trains, { bands: ['12_TO_18'], types: ['RAJDHANI'] })).toEqual([trains[2]]);
    expect(applyFilters(trains, { bands: ['6_TO_12'], types: ['RAJDHANI'] })).toEqual([]);
  });
});

describe('availableTypes and hasActiveFilters', () => {
  it('lists present types in a fixed order', () => {
    expect(
      availableTypes([
        train('EXPRESS', '07:00'),
        train('RAJDHANI', '08:00'),
        train('EXPRESS', '09:00'),
      ]),
    ).toEqual(['RAJDHANI', 'EXPRESS']);
  });

  it('knows when a filter is active', () => {
    expect(hasActiveFilters({ bands: [], types: [] })).toBe(false);
    expect(hasActiveFilters({ bands: [], types: ['EXPRESS'] })).toBe(true);
  });
});
