import { WEEKDAYS } from '@railgadi/shared';
import type { Station, Weekday } from '@railgadi/shared';
import { messages, weekdayLabels } from './messages';

export function stationLabel(station: Station): string {
  return `${station.name} (${station.code})`;
}

/** Minutes as `Xh Ym`. */
export function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

export function formatRunningDays(days: readonly Weekday[]): string {
  if (WEEKDAYS.every((day) => days.includes(day))) {
    return messages.daily;
  }
  return WEEKDAYS.filter((day) => days.includes(day))
    .map((day) => weekdayLabels[day])
    .join(', ');
}

/** `Date` (local midnight, as given by the date picker) to `dd/mm/yyyy`. */
export function formatPickedDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${String(date.getFullYear()).padStart(4, '0')}`;
}
