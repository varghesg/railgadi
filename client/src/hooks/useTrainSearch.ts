import { useEffect, useState } from 'react';
import type { SearchParams, Train } from '@railgadi/shared';
import { fetchTrains } from '../api/trainsApi';

/**
 * One search the page is showing. A new object is made for every submit, Back/Forward
 * step or retry, so the object itself tells searches apart.
 */
export interface ActiveSearch {
  params: SearchParams;
  /** Move focus to the results heading when the search settles. */
  focusOnSettle: boolean;
}

export type SearchStatus = 'idle' | 'loading' | 'success' | 'error';

interface Settled {
  for: ActiveSearch;
  outcome: 'success' | 'error';
  trains: Train[];
}

export interface TrainSearchResult {
  status: SearchStatus;
  trains: Train[];
}

const NO_TRAINS: Train[] = [];

/**
 * Runs the search for the active search. A newer search aborts the older request,
 * and a response for an older search is never shown.
 */
export function useTrainSearch(active: ActiveSearch | null): TrainSearchResult {
  const [settled, setSettled] = useState<Settled | null>(null);

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const controller = new AbortController();
    fetchTrains(active.params, controller.signal).then(
      (trains) => {
        if (!controller.signal.aborted) {
          setSettled({ for: active, outcome: 'success', trains });
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setSettled({ for: active, outcome: 'error', trains: NO_TRAINS });
        }
      },
    );
    return () => controller.abort();
  }, [active]);

  if (!active) {
    return { status: 'idle', trains: NO_TRAINS };
  }
  if (settled === null || settled.for !== active) {
    return { status: 'loading', trains: NO_TRAINS };
  }
  return { status: settled.outcome, trains: settled.trains };
}
