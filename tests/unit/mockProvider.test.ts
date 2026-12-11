import { describe, expect, it } from 'vitest';
import { TRAIN_TYPES, stationSource } from '@railgadi/shared';
import { SAMPLE_TRAINS } from '../../server/src/providers/mockData.js';
import { createMockProvider } from '../../server/src/providers/mockProvider.js';

const provider = createMockProvider();
const search = (from: string, to: string) => provider.findTrains({ from, to, date: '2026-12-21' });

function minutes(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

describe('sample data', () => {
  it('only uses stations that exist in the station data', () => {
    for (const train of SAMPLE_TRAINS) {
      for (const [code] of train.stops) {
        expect(stationSource.getByCode(code), `${train.number} ${code}`).toBeDefined();
      }
    }
  });

  it('has unique train numbers and no repeated station in a train', () => {
    const numbers = SAMPLE_TRAINS.map((train) => train.number);
    expect(new Set(numbers).size).toBe(numbers.length);
    for (const train of SAMPLE_TRAINS) {
      const codes = train.stops.map((stop) => stop[0]);
      expect(new Set(codes).size, train.number).toBe(codes.length);
    }
  });

  it('has times that only move forward along the route', () => {
    for (const train of SAMPLE_TRAINS) {
      let previous = -1;
      for (const [code, arrival, departure, day] of train.stops) {
        const arrive = day * 1440 + minutes(arrival);
        const leave = day * 1440 + minutes(departure);
        expect(arrive, `${train.number} ${code} arrival`).toBeGreaterThan(previous);
        expect(leave, `${train.number} ${code} departure`).toBeGreaterThanOrEqual(arrive);
        previous = leave;
      }
    }
  });

  it('covers every train type', () => {
    const types = new Set(SAMPLE_TRAINS.map((train) => train.type));
    for (const type of TRAIN_TYPES) {
      expect(types.has(type), type).toBe(true);
    }
  });
});

describe('mock provider', () => {
  it('returns several trains for a popular pair', async () => {
    const trains = await search('NDLS', 'BCT');
    expect(trains.length).toBeGreaterThanOrEqual(5);
    expect(new Set(trains.map((train) => train.type)).size).toBeGreaterThanOrEqual(4);
  });

  it('works out times, duration and the arrival day', async () => {
    const trains = await search('NDLS', 'BCT');
    const rajdhani = trains.find((train) => train.number === '12951');
    expect(rajdhani).toEqual({
      number: '12951',
      name: 'Mumbai Rajdhani',
      type: 'RAJDHANI',
      from: { code: 'NDLS', departureTime: '16:55' },
      to: { code: 'BCT', arrivalTime: '08:35', dayOffset: 1 },
      durationMinutes: 940,
      runsOn: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    });
  });

  it('finds trains between intermediate stops, measured from the boarding stop', async () => {
    const trains = await search('KOTA', 'BCT');
    const rajdhani = trains.find((train) => train.number === '12951');
    expect(rajdhani?.from.departureTime).toBe('21:40');
    expect(rajdhani?.durationMinutes).toBe(10 * 60 + 55);
  });

  it('reports a journey longer than 24 hours', async () => {
    const trains = await search('NDLS', 'MAS');
    const express = trains.find((train) => train.number === '12621');
    expect(express?.durationMinutes).toBeGreaterThan(24 * 60);
    expect(express?.to.dayOffset).toBe(2);
  });

  it('only returns trains that visit the From stop before the To stop', async () => {
    expect(await search('BCT', 'NDLS')).not.toContainEqual(
      expect.objectContaining({ number: '12951' }),
    );
    expect(await search('NDLS', 'GHY')).toEqual([]);
  });

  it('shifts running days to the weekday the train leaves the boarding stop', async () => {
    // 12302 leaves HWH on Tue, Fri and Sun and reaches PRYJ after midnight, so it leaves PRYJ on Wed, Sat and Mon.
    const trains = await search('PRYJ', 'NDLS');
    const train = trains.find((entry) => entry.number === '12302');
    expect(train?.runsOn).toEqual(['WED', 'SAT', 'MON']);
  });

  it('includes a train that arrives on the next day', async () => {
    const trains = await search('NDLS', 'BCT');
    expect(trains.some((train) => train.to.dayOffset > 0)).toBe(true);
  });
});
