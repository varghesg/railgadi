import { Tag, Tile } from '@carbon/react';
import { stationSource } from '@railgadi/shared';
import type { Train } from '@railgadi/shared';
import { formatDuration, formatRunningDays, stationLabel } from '../../format';
import { messages, typeLabels } from '../../messages';
import styles from './TrainCard.module.scss';

interface TrainCardProps {
  train: Train;
}

function nameOf(code: string): string {
  const station = stationSource.getByCode(code);
  return station ? stationLabel(station) : code;
}

export function TrainCard({ train }: TrainCardProps) {
  return (
    <Tile className={styles.card}>
      <div className={styles.header}>
        <h3 className={styles.title}>{messages.trainNumberName(train.number, train.name)}</h3>
        <Tag type="blue" size="md">
          {typeLabels[train.type]}
        </Tag>
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>{messages.departs}</dt>
          <dd>
            <div className={styles.time}>{train.from.departureTime}</div>
            <div className={styles.station}>{nameOf(train.from.code)}</div>
          </dd>
        </div>
        <div>
          <dt>{messages.arrives}</dt>
          <dd>
            <div className={styles.time}>
              {train.to.arrivalTime}
              {train.to.dayOffset > 0 && (
                <Tag type="gray" size="sm" className={styles.dayTag}>
                  {messages.nextDay(train.to.dayOffset)}
                </Tag>
              )}
            </div>
            <div className={styles.station}>{nameOf(train.to.code)}</div>
          </dd>
        </div>
        <div>
          <dt>{messages.duration}</dt>
          <dd>{formatDuration(train.durationMinutes)}</dd>
        </div>
        <div>
          <dt>{messages.runsOn}</dt>
          <dd>{formatRunningDays(train.runsOn)}</dd>
        </div>
      </dl>
    </Tile>
  );
}
