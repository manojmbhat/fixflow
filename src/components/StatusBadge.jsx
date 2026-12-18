import { STATUS_META } from '../utils/constants';
import './StatusBadge.css';

export function StatusBadge({ status, linkedToId }) {
  const meta = STATUS_META[status] || STATUS_META['Awaiting Review'];

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <span
        className="status-badge"
        style={{
          backgroundColor: meta.bg,
          color: meta.text,
          borderColor: meta.border,
        }}
      >
        <span
          className="status-badge-dot"
          style={{ backgroundColor: meta.color }}
          aria-hidden="true"
        />
        {status}
      </span>
      {linkedToId ? (
        <span className="status-badge-linked">Linked to Incident #{linkedToId}</span>
      ) : null}
    </span>
  );
}
