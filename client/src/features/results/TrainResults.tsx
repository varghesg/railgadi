import { Button, InlineNotification, SkeletonText, Tile } from '@carbon/react';
import { stationSource, toDisplayDate } from '@railgadi/shared';
import type { SearchParams, Train } from '@railgadi/shared';
import type { RefObject } from 'react';
import { stationLabel } from '../../format';
import { messages } from '../../messages';
import { TrainCard } from './TrainCard';
import styles from './TrainResults.module.scss';

interface TrainResultsProps {
  status: 'loading' | 'success' | 'error';
  params: SearchParams;
  /** Trains left after filters. */
  trains: readonly Train[];
  /** Trains loaded before filters. */
  totalCount: number;
  filtersActive: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onRetry: () => void;
  onClearFilters: () => void;
}

function stationText(code: string): string {
  const station = stationSource.getByCode(code);
  return station ? stationLabel(station) : code;
}

export function TrainResults({
  status,
  params,
  trains,
  totalCount,
  filtersActive,
  headingRef,
  onRetry,
  onClearFilters,
}: TrainResultsProps) {
  const heading = messages.resultsHeading(
    stationText(params.from),
    stationText(params.to),
    toDisplayDate(params.date),
  );

  return (
    <section aria-labelledby="results-heading" aria-busy={status === 'loading'}>
      <h2 id="results-heading" ref={headingRef} tabIndex={-1} className={styles.heading}>
        {heading}
      </h2>

      {status === 'loading' && (
        <div className={styles.skeleton}>
          <SkeletonText paragraph lineCount={3} />
          <SkeletonText paragraph lineCount={3} />
        </div>
      )}

      {status === 'error' && (
        <div>
          <InlineNotification
            kind="error"
            lowContrast
            hideCloseButton
            title={messages.errorTitle}
            subtitle={messages.errorBody}
          />
          <Button kind="tertiary" onClick={onRetry}>
            {messages.retry}
          </Button>
        </div>
      )}

      {status === 'success' && totalCount === 0 && (
        <Tile>
          <h3 className={styles.stateTitle}>{messages.emptyTitle}</h3>
          <p>{messages.emptyBody}</p>
        </Tile>
      )}

      {status === 'success' && totalCount > 0 && trains.length === 0 && (
        <Tile>
          <h3 className={styles.stateTitle}>{messages.noMatchTitle}</h3>
          <p>{messages.noMatchBody}</p>
          <Button kind="tertiary" size="sm" className={styles.stateAction} onClick={onClearFilters}>
            {messages.clearFilters}
          </Button>
        </Tile>
      )}

      {status === 'success' && trains.length > 0 && (
        <>
          <p className={styles.count}>
            {filtersActive
              ? messages.trainsShown(trains.length, totalCount)
              : messages.trainsFound(totalCount)}
          </p>
          <ul className={styles.list}>
            {trains.map((train) => (
              <li key={train.number} className={styles.item}>
                <TrainCard train={train} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
