import type { Station, StationCode } from '../types/index.js';
import { STATIONS } from './data.js';

/**
 * Where station data comes from. The only implementation today is static data;
 * live data can be added later as another implementation.
 */
export interface StationSource {
  getAll(): readonly Station[];
  getByCode(code: StationCode): Station | undefined;
  /** Case-insensitive search by code or name, best matches first. */
  find(query: string, limit?: number): Station[];
}

const DEFAULT_LIMIT = 10;

function rank(station: Station, query: string): number {
  const code = station.code.toLowerCase();
  const name = station.name.toLowerCase();
  if (code === query) {
    return 0;
  }
  if (code.startsWith(query)) {
    return 1;
  }
  if (name.startsWith(query)) {
    return 2;
  }
  if (name.includes(query)) {
    return 3;
  }
  return -1;
}

export function createStaticStationSource(stations: readonly Station[]): StationSource {
  const byCode = new Map<StationCode, Station>(stations.map((s) => [s.code, s]));

  return {
    getAll: () => stations,
    getByCode: (code) => byCode.get(code),
    find: (query, limit = DEFAULT_LIMIT) => {
      const needle = query.trim().toLowerCase();
      const ranked =
        needle === ''
          ? stations.map((station) => ({ station, score: 0 }))
          : stations
              .map((station) => ({ station, score: rank(station, needle) }))
              .filter((entry) => entry.score >= 0);
      ranked.sort(
        (a, b) => a.score - b.score || a.station.name.localeCompare(b.station.name, 'en'),
      );
      return ranked.slice(0, limit).map((entry) => entry.station);
    },
  };
}

export const stationSource: StationSource = createStaticStationSource(STATIONS);
