import type { TrainType, Weekday } from '@railgadi/shared';

/**
 * Stop of a sample train: station code, arrival time, departure time and the number of
 * days after the train left its first station. A train does not wait across midnight at a stop.
 */
export type SampleStop = readonly [code: string, arrival: string, departure: string, day: number];

export interface SampleTrain {
  number: string;
  name: string;
  type: TrainType;
  /** Weekdays on which the train leaves its first station. */
  originRunsOn: readonly Weekday[];
  stops: readonly SampleStop[];
}

const DAILY: readonly Weekday[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

/**
 * Sample data for development and demonstration. These are not real timetables.
 * Covers every train type, partial running days, overnight arrivals and a journey over 24 hours.
 */
export const SAMPLE_TRAINS: readonly SampleTrain[] = [
  // New Delhi to Mumbai: several trains, to exercise longer lists.
  {
    number: '12951',
    name: 'Mumbai Rajdhani',
    type: 'RAJDHANI',
    originRunsOn: DAILY,
    stops: [
      ['NDLS', '16:55', '16:55', 0],
      ['KOTA', '21:35', '21:40', 0],
      ['BRC', '03:15', '03:25', 1],
      ['ST', '05:10', '05:15', 1],
      ['BCT', '08:35', '08:35', 1],
    ],
  },
  {
    number: '12953',
    name: 'August Kranti Rajdhani',
    type: 'RAJDHANI',
    originRunsOn: DAILY,
    stops: [
      ['NDLS', '17:30', '17:30', 0],
      ['KOTA', '22:50', '22:55', 0],
      ['BRC', '04:20', '04:30', 1],
      ['BCT', '09:10', '09:10', 1],
    ],
  },
  {
    number: '12925',
    name: 'Paschim Express',
    type: 'EXPRESS',
    originRunsOn: ['TUE', 'THU', 'SAT'],
    stops: [
      ['NDLS', '11:00', '11:00', 0],
      ['KOTA', '20:30', '20:40', 0],
      ['BRC', '06:10', '06:25', 1],
      ['ST', '08:50', '08:55', 1],
      ['BCT', '12:55', '12:55', 1],
    ],
  },
  {
    number: '22209',
    name: 'Mumbai Duronto',
    type: 'DURONTO',
    originRunsOn: ['MON', 'THU'],
    stops: [
      ['NDLS', '23:00', '23:00', 0],
      ['BCT', '15:30', '15:30', 1],
    ],
  },
  {
    number: '12909',
    name: 'Mumbai Superfast',
    type: 'SUPERFAST',
    originRunsOn: ['MON', 'TUE', 'THU', 'FRI', 'SAT', 'SUN'],
    stops: [
      ['NDLS', '05:10', '05:10', 0],
      ['KOTA', '11:20', '11:25', 0],
      ['BRC', '20:10', '20:20', 0],
      ['BCT', '02:10', '02:10', 1],
    ],
  },
  {
    number: '12952',
    name: 'New Delhi Rajdhani',
    type: 'RAJDHANI',
    originRunsOn: DAILY,
    stops: [
      ['BCT', '17:00', '17:00', 0],
      ['ST', '19:50', '19:55', 0],
      ['BRC', '21:50', '22:00', 0],
      ['KOTA', '03:45', '03:50', 1],
      ['NDLS', '08:30', '08:30', 1],
    ],
  },
  // Delhi to Howrah and back.
  {
    number: '12301',
    name: 'Howrah Rajdhani',
    type: 'RAJDHANI',
    originRunsOn: DAILY,
    stops: [
      ['NDLS', '16:50', '16:50', 0],
      ['CNB', '21:20', '21:25', 0],
      ['PRYJ', '23:15', '23:20', 0],
      ['PNBE', '03:30', '03:35', 1],
      ['HWH', '09:55', '09:55', 1],
    ],
  },
  {
    number: '12302',
    name: 'New Delhi Rajdhani via Patna',
    type: 'RAJDHANI',
    originRunsOn: ['TUE', 'FRI', 'SUN'],
    stops: [
      ['HWH', '16:55', '16:55', 0],
      ['PNBE', '22:15', '22:20', 0],
      ['PRYJ', '02:25', '02:30', 1],
      ['CNB', '04:30', '04:35', 1],
      ['NDLS', '10:05', '10:05', 1],
    ],
  },
  {
    number: '12259',
    name: 'Sealdah Duronto',
    type: 'DURONTO',
    originRunsOn: ['MON', 'THU', 'SAT'],
    stops: [
      ['NDLS', '20:05', '20:05', 0],
      ['PRYJ', '02:20', '02:25', 1],
      ['SDAH', '11:30', '11:30', 1],
    ],
  },
  {
    number: '12311',
    name: 'Howrah Delhi Mail',
    type: 'EXPRESS',
    originRunsOn: ['MON', 'WED', 'FRI', 'SAT'],
    stops: [
      ['HWH', '19:40', '19:40', 0],
      ['PNBE', '03:30', '03:40', 1],
      ['PRYJ', '08:15', '08:25', 1],
      ['CNB', '10:30', '10:35', 1],
      ['NDLS', '15:30', '15:30', 1],
    ],
  },
  // Shatabdi trains: daytime, with weekly rest days.
  {
    number: '12001',
    name: 'Bhopal Shatabdi',
    type: 'SHATABDI',
    originRunsOn: ['MON', 'TUE', 'WED', 'THU', 'SAT', 'SUN'],
    stops: [
      ['NDLS', '06:00', '06:00', 0],
      ['AGC', '08:08', '08:10', 0],
      ['GWL', '09:15', '09:17', 0],
      ['BPL', '14:25', '14:25', 0],
    ],
  },
  {
    number: '12002',
    name: 'New Delhi Shatabdi',
    type: 'SHATABDI',
    originRunsOn: ['MON', 'TUE', 'WED', 'THU', 'SAT', 'SUN'],
    stops: [
      ['BPL', '14:35', '14:35', 0],
      ['GWL', '19:45', '19:47', 0],
      ['AGC', '20:50', '20:52', 0],
      ['NDLS', '23:00', '23:00', 0],
    ],
  },
  {
    number: '12003',
    name: 'Lucknow Shatabdi',
    type: 'SHATABDI',
    originRunsOn: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
    stops: [
      ['NDLS', '06:10', '06:10', 0],
      ['CNB', '10:35', '10:37', 0],
      ['LKO', '12:40', '12:40', 0],
    ],
  },
  {
    number: '12004',
    name: 'New Delhi Shatabdi via Kanpur',
    type: 'SHATABDI',
    originRunsOn: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
    stops: [
      ['LKO', '15:25', '15:25', 0],
      ['CNB', '17:35', '17:37', 0],
      ['NDLS', '22:15', '22:15', 0],
    ],
  },
  {
    number: '12009',
    name: 'Ahmedabad Shatabdi',
    type: 'SHATABDI',
    originRunsOn: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
    stops: [
      ['BCT', '06:25', '06:25', 0],
      ['ST', '09:20', '09:25', 0],
      ['BRC', '11:05', '11:10', 0],
      ['ADI', '13:25', '13:25', 0],
    ],
  },
  {
    number: '12010',
    name: 'Mumbai Shatabdi',
    type: 'SHATABDI',
    originRunsOn: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
    stops: [
      ['ADI', '14:40', '14:40', 0],
      ['BRC', '16:50', '16:55', 0],
      ['ST', '18:40', '18:45', 0],
      ['BCT', '21:50', '21:50', 0],
    ],
  },
  // South: a journey over 24 hours, and Superfast services.
  {
    number: '12621',
    name: 'Tamil Nadu Express',
    type: 'SUPERFAST',
    originRunsOn: DAILY,
    stops: [
      ['NDLS', '22:30', '22:30', 0],
      ['AGC', '01:35', '01:37', 1],
      ['GWL', '02:50', '02:55', 1],
      ['BPL', '07:00', '07:10', 1],
      ['NGP', '13:20', '13:30', 1],
      ['SC', '20:00', '20:10', 1],
      ['BZA', '23:25', '23:35', 1],
      ['MAS', '06:10', '06:10', 2],
    ],
  },
  {
    number: '12622',
    name: 'Tamil Nadu Express to New Delhi',
    type: 'SUPERFAST',
    originRunsOn: DAILY,
    stops: [
      ['MAS', '22:00', '22:00', 0],
      ['BZA', '03:40', '03:50', 1],
      ['SC', '08:00', '08:10', 1],
      ['NGP', '14:30', '14:40', 1],
      ['BPL', '20:45', '20:55', 1],
      ['GWL', '01:00', '01:05', 2],
      ['AGC', '02:15', '02:17', 2],
      ['NDLS', '05:55', '05:55', 2],
    ],
  },
  {
    number: '12627',
    name: 'Karnataka Express',
    type: 'SUPERFAST',
    originRunsOn: DAILY,
    stops: [
      ['SBC', '19:20', '19:20', 0],
      ['SC', '06:10', '06:20', 1],
      ['NGP', '14:00', '14:10', 1],
      ['BPL', '20:30', '20:40', 1],
      ['AGC', '03:50', '03:52', 2],
      ['NDLS', '06:15', '06:15', 2],
    ],
  },
  {
    number: '12628',
    name: 'Karnataka Express to Bengaluru',
    type: 'SUPERFAST',
    originRunsOn: DAILY,
    stops: [
      ['NDLS', '21:15', '21:15', 0],
      ['AGC', '00:20', '00:22', 1],
      ['BPL', '06:30', '06:40', 1],
      ['NGP', '13:15', '13:25', 1],
      ['SC', '20:45', '20:55', 1],
      ['SBC', '08:00', '08:00', 2],
    ],
  },
  {
    number: '12695',
    name: 'Chennai Trivandrum Superfast',
    type: 'SUPERFAST',
    originRunsOn: DAILY,
    stops: [
      ['MAS', '15:40', '15:40', 0],
      ['CBE', '21:50', '21:55', 0],
      ['ERS', '01:55', '02:00', 1],
      ['TVC', '06:45', '06:45', 1],
    ],
  },
  {
    number: '12696',
    name: 'Trivandrum Chennai Superfast',
    type: 'SUPERFAST',
    originRunsOn: DAILY,
    stops: [
      ['TVC', '17:20', '17:20', 0],
      ['ERS', '21:25', '21:30', 0],
      ['CBE', '01:30', '01:35', 1],
      ['MAS', '07:40', '07:40', 1],
    ],
  },
  {
    number: '12213',
    name: 'Chennai Duronto',
    type: 'DURONTO',
    originRunsOn: ['TUE', 'FRI'],
    stops: [
      ['LTT', '11:00', '11:00', 0],
      ['PUNE', '14:30', '14:35', 0],
      ['SC', '00:15', '00:20', 1],
      ['MAS', '08:00', '08:00', 1],
    ],
  },
  // Express and passenger services.
  {
    number: '12229',
    name: 'Lucknow Express',
    type: 'EXPRESS',
    originRunsOn: DAILY,
    stops: [
      ['NDLS', '22:00', '22:00', 0],
      ['CNB', '03:50', '03:55', 1],
      ['LKO', '06:10', '06:10', 1],
    ],
  },
  {
    number: '11043',
    name: 'Pune Nagpur Express',
    type: 'EXPRESS',
    originRunsOn: ['TUE', 'THU', 'SUN'],
    stops: [
      ['PUNE', '15:50', '15:50', 0],
      ['NGP', '05:45', '05:45', 1],
    ],
  },
  {
    number: '54401',
    name: 'Delhi Agra Passenger',
    type: 'PASSENGER',
    originRunsOn: DAILY,
    stops: [
      ['NDLS', '05:20', '05:20', 0],
      ['AGC', '09:55', '09:55', 0],
    ],
  },
  {
    number: '54402',
    name: 'Agra Delhi Passenger',
    type: 'PASSENGER',
    originRunsOn: DAILY,
    stops: [
      ['AGC', '17:10', '17:10', 0],
      ['NDLS', '21:45', '21:45', 0],
    ],
  },
  {
    number: '59801',
    name: 'Kota Jaipur Passenger',
    type: 'PASSENGER',
    originRunsOn: DAILY,
    stops: [
      ['KOTA', '07:00', '07:00', 0],
      ['JP', '11:45', '11:45', 0],
    ],
  },
  {
    number: '59051',
    name: 'Mumbai Surat Passenger',
    type: 'PASSENGER',
    originRunsOn: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
    stops: [
      ['BCT', '05:30', '05:30', 0],
      ['ST', '11:15', '11:15', 0],
    ],
  },
  {
    number: '51101',
    name: 'Kanpur Lucknow Passenger',
    type: 'PASSENGER',
    originRunsOn: DAILY,
    stops: [
      ['CNB', '06:30', '06:30', 0],
      ['LKO', '08:50', '08:50', 0],
    ],
  },
];
