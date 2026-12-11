import { Button, Checkbox, CheckboxGroup } from '@carbon/react';
import { DEPARTURE_BANDS, availableTypes, hasActiveFilters } from '@railgadi/shared';
import type { DepartureBand, Train, TrainFilters, TrainType } from '@railgadi/shared';
import { bandLabels, messages, typeLabels } from '../../messages';
import styles from './FilterPanel.module.scss';

interface FilterPanelProps {
  /** Trains loaded before filters; decides which train types are offered. */
  trains: readonly Train[];
  filters: TrainFilters;
  onChange: (filters: TrainFilters) => void;
  onClear: () => void;
}

function toggle<T>(list: readonly T[], value: T, on: boolean): T[] {
  const without = list.filter((item) => item !== value);
  return on ? [...without, value] : without;
}

export function FilterPanel({ trains, filters, onChange, onClear }: FilterPanelProps) {
  const types = availableTypes(trains);

  return (
    <section aria-labelledby="filters-heading" className={styles.panel}>
      <h2 id="filters-heading" className={styles.heading}>
        {messages.filtersHeading}
      </h2>
      <CheckboxGroup legendText={messages.departureFilter}>
        {DEPARTURE_BANDS.map((band: DepartureBand) => (
          <Checkbox
            key={band}
            id={`filter-band-${band}`}
            labelText={bandLabels[band]}
            checked={filters.bands.includes(band)}
            onChange={(_, { checked }) =>
              onChange({ ...filters, bands: toggle(filters.bands, band, checked) })
            }
          />
        ))}
      </CheckboxGroup>
      <CheckboxGroup legendText={messages.typeFilter} className={styles.group}>
        {types.map((type: TrainType) => (
          <Checkbox
            key={type}
            id={`filter-type-${type}`}
            labelText={typeLabels[type]}
            checked={filters.types.includes(type)}
            onChange={(_, { checked }) =>
              onChange({ ...filters, types: toggle(filters.types, type, checked) })
            }
          />
        ))}
      </CheckboxGroup>
      <Button kind="tertiary" size="sm" disabled={!hasActiveFilters(filters)} onClick={onClear}>
        {messages.clearFilters}
      </Button>
    </section>
  );
}
