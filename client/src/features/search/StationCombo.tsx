import { ComboBox } from '@carbon/react';
import { stationSource } from '@railgadi/shared';
import type { Station } from '@railgadi/shared';
import { stationLabel } from '../../format';
import { messages } from '../../messages';

interface StationComboProps {
  id: string;
  label: string;
  value: Station | null;
  errorText: string | undefined;
  onChange: (station: Station | null) => void;
}

const STATIONS = stationSource.getAll();

function matches(station: Station, input: string | null, selected: Station | null): boolean {
  if (input === null || input.trim() === '') {
    return true;
  }
  // Show the whole list again when the box holds the chosen station's own label.
  if (selected !== null && input === stationLabel(selected)) {
    return true;
  }
  return stationSource.find(input, STATIONS.length).some((found) => found.code === station.code);
}

export function StationCombo({ id, label, value, errorText, onChange }: StationComboProps) {
  return (
    <ComboBox<Station>
      id={id}
      titleText={label}
      placeholder={messages.stationPlaceholder}
      items={STATIONS as Station[]}
      itemToString={(item) => (item ? stationLabel(item) : '')}
      selectedItem={value}
      shouldFilterItem={({ item, inputValue }) => matches(item, inputValue, value)}
      onChange={({ selectedItem }) => onChange(selectedItem ?? null)}
      invalid={errorText !== undefined}
      invalidText={errorText ?? ''}
    />
  );
}
