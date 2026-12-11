import { TRAIN_TYPES } from '../types/index.js';
import type { DepartureBand, Train, TrainFilters, TrainType } from '../types/index.js';

/** Band of a `HH:mm` departure time: before 06:00, 06:00-11:59, 12:00-17:59, 18:00 or later. */
export function bandOf(departureTime: string): DepartureBand {
  const hour = Number(departureTime.slice(0, 2));
  if (hour < 6) {
    return 'BEFORE_6';
  }
  if (hour < 12) {
    return '6_TO_12';
  }
  if (hour < 18) {
    return '12_TO_18';
  }
  return '18_OR_LATER';
}

/** Train types present in the list, in a fixed display order. */
export function availableTypes(trains: readonly Pick<Train, 'type'>[]): TrainType[] {
  const present = new Set(trains.map((train) => train.type));
  return TRAIN_TYPES.filter((type) => present.has(type));
}

export const NO_FILTERS: TrainFilters = { bands: [], types: [] };

export function hasActiveFilters(filters: TrainFilters): boolean {
  return filters.bands.length > 0 || filters.types.length > 0;
}

/**
 * Keeps trains that match the selected bands and the selected types.
 * An empty selection in a filter does not restrict the list. Order is preserved.
 */
export function applyFilters<T extends Pick<Train, 'type'> & { from: { departureTime: string } }>(
  trains: readonly T[],
  filters: TrainFilters,
): T[] {
  return trains.filter((train) => {
    const bandOk =
      filters.bands.length === 0 || filters.bands.includes(bandOf(train.from.departureTime));
    const typeOk = filters.types.length === 0 || filters.types.includes(train.type);
    return bandOk && typeOk;
  });
}
