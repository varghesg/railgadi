import { WEEKDAYS } from '@railgadi/shared';
import type { SearchParams, Train, Weekday } from '@railgadi/shared';
import { SAMPLE_TRAINS } from './mockData.js';
import type { SampleTrain } from './mockData.js';
import type { TrainProvider } from './types.js';

function minutesOfDay(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

function shiftWeekdays(days: readonly Weekday[], shift: number): Weekday[] {
  return days.map((day) => {
    const index = WEEKDAYS.indexOf(day);
    return WEEKDAYS[(index + shift) % WEEKDAYS.length] as Weekday;
  });
}

function match(train: SampleTrain, params: SearchParams): Train | null {
  const fromIndex = train.stops.findIndex((stop) => stop[0] === params.from);
  const toIndex = train.stops.findIndex((stop) => stop[0] === params.to);
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= toIndex) {
    return null;
  }
  const fromStop = train.stops[fromIndex];
  const toStop = train.stops[toIndex];
  if (!fromStop || !toStop) {
    return null;
  }

  const departure = fromStop[2];
  const arrival = toStop[1];
  const departureMinutes = fromStop[3] * 1440 + minutesOfDay(departure);
  const arrivalMinutes = toStop[3] * 1440 + minutesOfDay(arrival);

  return {
    number: train.number,
    name: train.name,
    type: train.type,
    from: { code: fromStop[0], departureTime: departure },
    to: { code: toStop[0], arrivalTime: arrival, dayOffset: toStop[3] - fromStop[3] },
    durationMinutes: arrivalMinutes - departureMinutes,
    runsOn: shiftWeekdays(train.originRunsOn, fromStop[3]),
  };
}

/** Built-in provider that serves sample trains. It never fails and makes no network call. */
export function createMockProvider(trains: readonly SampleTrain[] = SAMPLE_TRAINS): TrainProvider {
  return {
    findTrains: (params) => {
      const found = trains
        .map((train) => match(train, params))
        .filter((train): train is Train => train !== null);
      return Promise.resolve(found);
    },
  };
}
