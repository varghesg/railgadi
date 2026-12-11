import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { Button, Column, DatePicker, DatePickerInput, Form, Grid, IconButton } from '@carbon/react';
import { ArrowsHorizontal } from '@carbon/icons-react';
import {
  MAX_ADVANCE_DAYS,
  addDays,
  toApiDate,
  toDisplayDate,
  todayInKolkata,
} from '@railgadi/shared';
import type { SearchFieldErrors, Station } from '@railgadi/shared';
import { formatPickedDate } from '../../format';
import { fieldError, fieldLabels, messages } from '../../messages';
import type { FieldName } from '../../messages';
import type { FormValues } from './searchState';
import { StationCombo } from './StationCombo';
import styles from './SearchForm.module.scss';

const FIELD_IDS: Record<FieldName, string> = {
  from: 'from-station',
  to: 'to-station',
  date: 'journey-date',
};

const FIELD_ORDER: FieldName[] = ['from', 'to', 'date'];

interface SearchFormProps {
  values: FormValues;
  errors: SearchFieldErrors;
  busy: boolean;
  /** Increases each time a submit fails, to move focus to the error summary. */
  summaryFocusToken: number;
  /** Text announced after the stations are swapped. */
  swapAnnouncement: string;
  onFromChange: (station: Station | null) => void;
  onToChange: (station: Station | null) => void;
  onDateChange: (dateText: string) => void;
  onSwap: () => void;
  onSubmit: () => void;
}

export function SearchForm({
  values,
  errors,
  busy,
  summaryFocusToken,
  swapAnnouncement,
  onFromChange,
  onToChange,
  onDateChange,
  onSwap,
  onSubmit,
}: SearchFormProps) {
  const summaryRef = useRef<HTMLDivElement>(null);

  // The date picker is only given complete, real dates. Giving it half-typed text
  // would make it rewrite the box while the user is still typing.
  const [pickerDate, setPickerDate] = useState(values.dateText);
  if (toApiDate(values.dateText) !== null && values.dateText !== pickerDate) {
    setPickerDate(values.dateText);
  }

  useEffect(() => {
    if (summaryFocusToken > 0) {
      summaryRef.current?.focus();
    }
  }, [summaryFocusToken]);

  const today = todayInKolkata();
  const minDate = toDisplayDate(today);
  const maxDate = toDisplayDate(addDays(today, MAX_ADVANCE_DAYS));

  const errorText = (field: FieldName): string | undefined => {
    const code = errors[field];
    return code === undefined ? undefined : fieldError(field, code);
  };

  const summaryItems = FIELD_ORDER.flatMap((field) => {
    const text = errorText(field);
    return text === undefined ? [] : [{ field, text }];
  });

  function focusField(event: MouseEvent<HTMLAnchorElement>, field: FieldName): void {
    event.preventDefault();
    document.getElementById(FIELD_IDS[field])?.focus();
  }

  return (
    <Form
      aria-labelledby="search-heading"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {summaryItems.length > 0 && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          className={styles.summary}
          aria-labelledby="error-summary-title"
          role="group"
        >
          <h2 id="error-summary-title" className={styles.summaryTitle}>
            {messages.errorSummaryTitle}
          </h2>
          <ul className={styles.summaryList}>
            {summaryItems.map(({ field, text }) => (
              <li key={field}>
                <a href={`#${FIELD_IDS[field]}`} onClick={(event) => focusField(event, field)}>
                  {fieldLabels[field]}: {text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Grid narrow className={styles.grid}>
        <Column sm={4} md={3} lg={5}>
          <StationCombo
            id={FIELD_IDS.from}
            label={fieldLabels.from}
            value={values.from}
            errorText={errorText('from')}
            onChange={onFromChange}
          />
        </Column>
        <Column sm={4} md={2} lg={1} className={styles.swapColumn}>
          <IconButton label={messages.swapLabel} kind="ghost" align="bottom" onClick={onSwap}>
            <ArrowsHorizontal />
          </IconButton>
        </Column>
        <Column sm={4} md={3} lg={5}>
          <StationCombo
            id={FIELD_IDS.to}
            label={fieldLabels.to}
            value={values.to}
            errorText={errorText('to')}
            onChange={onToChange}
          />
        </Column>
        <Column sm={4} md={4} lg={3}>
          <DatePicker
            datePickerType="single"
            dateFormat="d/m/Y"
            minDate={minDate}
            maxDate={maxDate}
            value={pickerDate}
            onChange={(dates) => {
              const picked = dates[0];
              if (picked) {
                onDateChange(formatPickedDate(picked));
              }
            }}
          >
            <DatePickerInput
              id={FIELD_IDS.date}
              labelText={fieldLabels.date}
              placeholder={messages.datePlaceholder}
              invalid={errorText('date') !== undefined}
              invalidText={errorText('date') ?? ''}
              onChange={(event) => onDateChange(event.target.value)}
            />
          </DatePicker>
        </Column>
        <Column sm={4} md={4} lg={2} className={styles.submitColumn}>
          <Button type="submit" disabled={busy} className={styles.submit}>
            {busy ? messages.searchingButton : messages.searchButton}
          </Button>
        </Column>
      </Grid>
      <div className="cds--visually-hidden" role="status" aria-live="polite">
        {swapAnnouncement}
      </div>
    </Form>
  );
}
