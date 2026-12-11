import { describe, expect, it } from 'vitest';
import { STATIONS, stationSource } from '@railgadi/shared';

describe('station data', () => {
  it('has unique, well-formed codes', () => {
    const codes = STATIONS.map((station) => station.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) {
      expect(code).toMatch(/^[A-Z0-9]{2,5}$/);
    }
  });

  it('looks stations up by code', () => {
    expect(stationSource.getByCode('NDLS')?.name).toBe('New Delhi');
    expect(stationSource.getByCode('XXXX')).toBeUndefined();
  });
});

describe('station search', () => {
  it('matches by code, ignoring case, with an exact code first', () => {
    expect(stationSource.find('ndls')[0]?.code).toBe('NDLS');
  });

  it('matches by name', () => {
    const codes = stationSource.find('mumbai').map((station) => station.code);
    expect(codes).toContain('BCT');
    expect(codes).toContain('CSMT');
  });

  it('matches inside a name', () => {
    expect(stationSource.find('tilak').map((station) => station.code)).toEqual(['LTT']);
  });

  it('returns nothing for an unknown query', () => {
    expect(stationSource.find('qqqq')).toEqual([]);
  });

  it('respects the limit and returns stations for an empty query', () => {
    expect(stationSource.find('', 5)).toHaveLength(5);
  });
});
