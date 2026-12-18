import { STATUS_META, formatDateTime } from '../utils/constants';
import { StatusBadge } from './StatusBadge';
import './StatusTimeline.css';

export function StatusTimeline({ history = [] }) {
  if (!history.length) {
    return <p className="field-hint">No status transitions recorded yet.</p>;
  }

  return (
    <ol className="timeline-list" aria-label="Incident status history">
      {history.map((entry, idx) => {
        const meta = STATUS_META[entry.status] || STATUS_META['Awaiting Review'];
        const isRejection = entry.status === 'Reopened';

        return (
          <li className="timeline-item" key={entry.id || `${entry.timestamp}-${idx}`}>
            <span
              className="timeline-dot"
              style={{ backgroundColor: meta.color }}
              aria-hidden="true"
            />
            <div className="timeline-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="timeline-title">{entry.action}</span>
                <StatusBadge status={entry.status} />
              </div>
              <time className="timeline-time" dateTime={entry.timestamp}>
                {formatDateTime(entry.timestamp)}
              </time>
            </div>
            <div className="timeline-actor">
              By <strong>{entry.actorName}</strong> ({entry.actorRole})
            </div>
            {entry.note ? (
              <div className={`timeline-note ${isRejection ? 'is-rejection' : ''}`}>
                {isRejection ? <strong>Rejection reason: </strong> : null}
                {entry.note}
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
