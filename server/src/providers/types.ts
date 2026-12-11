import type { SearchParams, Train } from '@railgadi/shared';

/**
 * Source of train data. The built-in mock provider is the only implementation today;
 * a real provider can implement this interface later without other changes.
 *
 * `runsOn` on each returned train is the weekdays on which the train departs from
 * `params.from`. The provider does not filter by date; the service does.
 */
export interface TrainProvider {
  findTrains(params: SearchParams, signal?: AbortSignal): Promise<Train[]>;
}

/** The provider did not answer in time. Carries no provider message. */
export class UpstreamTimeoutError extends Error {
  constructor() {
    super('Train provider timed out');
    this.name = 'UpstreamTimeoutError';
  }
}

/** The provider failed or returned unusable data. Carries no provider message. */
export class UpstreamError extends Error {
  constructor() {
    super('Train provider failed');
    this.name = 'UpstreamError';
  }
}
