import { useEffect, useRef, useState } from 'react';
import { Column, Grid } from '@carbon/react';
import { NO_FILTERS, applyFilters, hasActiveFilters, validateSearch } from '@railgadi/shared';
import type { SearchFieldErrors, Station, TrainFilters } from '@railgadi/shared';
import { FilterPanel } from '../filters/FilterPanel';
import { TrainResults } from '../results/TrainResults';
import { SearchForm } from '../search/SearchForm';
import { stateFromUrl, toSearchInput, urlFromParams } from '../search/searchState';
import type { FormValues } from '../search/searchState';
import { stationLabel } from '../../format';
import { useTrainSearch } from '../../hooks/useTrainSearch';
import type { ActiveSearch, SearchStatus } from '../../hooks/useTrainSearch';
import { messages } from '../../messages';
import styles from './SearchPage.module.scss';

interface FilterState {
  /** The search these filters belong to. Filters are ignored once a newer search is active. */
  for: ActiveSearch | null;
  filters: TrainFilters;
}

function statusMessage(
  status: SearchStatus,
  total: number,
  shown: number,
  filtersActive: boolean,
): string {
  switch (status) {
    case 'loading':
      return messages.loading;
    case 'error':
      return messages.errorTitle;
    case 'success':
      if (total === 0) {
        return messages.emptyTitle;
      }
      if (shown === 0) {
        return messages.noMatchStatus;
      }
      return filtersActive ? messages.trainsShown(shown, total) : messages.trainsFound(total);
    default:
      return '';
  }
}

export function SearchPage() {
  const [initial] = useState(() => stateFromUrl(window.location.search));
  const [values, setValues] = useState<FormValues>(initial.values);
  const [errors, setErrors] = useState<SearchFieldErrors>(initial.errors);
  const [active, setActive] = useState<ActiveSearch | null>(
    initial.params ? { params: initial.params, focusOnSettle: false } : null,
  );
  const [summaryFocusToken, setSummaryFocusToken] = useState(0);
  const [swapAnnouncement, setSwapAnnouncement] = useState('');
  const [filterState, setFilterState] = useState<FilterState>({ for: null, filters: NO_FILTERS });
  const headingRef = useRef<HTMLHeadingElement>(null);

  const { status, trains } = useTrainSearch(active);
  const filters = filterState.for === active ? filterState.filters : NO_FILTERS;
  const filtersActive = hasActiveFilters(filters);
  const visibleTrains = applyFilters(trains, filters);

  // Back and Forward restore the earlier search.
  useEffect(() => {
    function onPopState(): void {
      const restored = stateFromUrl(window.location.search);
      setValues(restored.values);
      setErrors(restored.errors);
      setSwapAnnouncement('');
      setActive(restored.params ? { params: restored.params, focusOnSettle: false } : null);
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // After a search the user started settles, move focus to the results heading.
  useEffect(() => {
    if (active?.focusOnSettle && (status === 'success' || status === 'error')) {
      headingRef.current?.focus();
    }
  }, [active, status]);

  function clearError(field: keyof SearchFieldErrors): void {
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function changeFrom(station: Station | null): void {
    setValues((current) => ({ ...current, from: station }));
    clearError('from');
    clearError('to');
  }

  function changeTo(station: Station | null): void {
    setValues((current) => ({ ...current, to: station }));
    clearError('to');
  }

  function changeDate(dateText: string): void {
    setValues((current) => ({ ...current, dateText }));
    clearError('date');
  }

  function swap(): void {
    setValues((current) => ({ ...current, from: current.to, to: current.from }));
    clearError('from');
    clearError('to');
    // After the swap the old To station is the new From station.
    const { from: newTo, to: newFrom } = values;
    setSwapAnnouncement(
      messages.swapped(newFrom ? stationLabel(newFrom) : '', newTo ? stationLabel(newTo) : ''),
    );
  }

  function submit(): void {
    const result = validateSearch(toSearchInput(values));
    if (!result.ok) {
      setErrors(result.errors);
      setSummaryFocusToken((token) => token + 1);
      return;
    }
    setErrors({});
    const url = urlFromParams(result.value);
    if (window.location.search === url) {
      window.history.replaceState(null, '', url);
    } else {
      window.history.pushState(null, '', url);
    }
    setActive({ params: result.value, focusOnSettle: true });
  }

  function retry(): void {
    setActive((current) => (current ? { ...current, focusOnSettle: true } : current));
  }

  function changeFilters(next: TrainFilters): void {
    setFilterState({ for: active, filters: next });
  }

  function clearFilters(): void {
    setFilterState({ for: active, filters: NO_FILTERS });
    headingRef.current?.focus();
  }

  const showFilters = status === 'success' && trains.length > 0;

  return (
    <Grid className={styles.page}>
      <Column sm={4} md={8} lg={16}>
        <h1 id="search-heading" className={styles.title}>
          {messages.pageTitle}
        </h1>
        <p className={styles.intro}>{messages.pageIntro}</p>
        <SearchForm
          values={values}
          errors={errors}
          busy={status === 'loading'}
          summaryFocusToken={summaryFocusToken}
          swapAnnouncement={swapAnnouncement}
          onFromChange={changeFrom}
          onToChange={changeTo}
          onDateChange={changeDate}
          onSwap={swap}
          onSubmit={submit}
        />
      </Column>
      {active && status !== 'idle' && (
        <>
          {showFilters && (
            <Column sm={4} md={8} lg={4} className={styles.filters}>
              <FilterPanel
                trains={trains}
                filters={filters}
                onChange={changeFilters}
                onClear={clearFilters}
              />
            </Column>
          )}
          <Column sm={4} md={8} lg={showFilters ? 12 : 16} className={styles.results}>
            <TrainResults
              status={status}
              params={active.params}
              trains={visibleTrains}
              totalCount={trains.length}
              filtersActive={filtersActive}
              headingRef={headingRef}
              onRetry={retry}
              onClearFilters={clearFilters}
            />
          </Column>
        </>
      )}
      <div className="cds--visually-hidden" role="status" aria-live="polite">
        {statusMessage(status, trains.length, visibleTrains.length, filtersActive)}
      </div>
    </Grid>
  );
}
