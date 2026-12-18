import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

export function LoadingSkeleton({ rows = 3, height = 96 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="card card-padded"
          style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: height }}
        >
          <div className="skeleton" style={{ width: '38%', height: 18 }} />
          <div className="skeleton" style={{ width: '72%', height: 14 }} />
          <div className="skeleton" style={{ width: '54%', height: 14 }} />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div
      className="card card-padded"
      style={{
        textAlign: 'center',
        padding: '44px 24px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: '12px',
          background: 'var(--bg-subtle)',
          color: 'var(--text-muted)',
          display: 'grid',
          placeItems: 'center',
        }}
        aria-hidden="true"
      >
        <Icon size={24} />
      </div>
      <h3 style={{ fontSize: '1.08rem' }}>{title}</h3>
      {description ? (
        <p style={{ color: 'var(--text-secondary)', maxWidth: '46ch', fontSize: '0.92rem' }}>
          {description}
        </p>
      ) : null}
      {action ? <div style={{ marginTop: 6 }}>{action}</div> : null}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="callout callout-danger" role="alert">
      <AlertCircle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1 }}>
        <strong>Something went wrong</strong>
        <p style={{ marginTop: 2 }}>{message || 'Unable to load requested data.'}</p>
      </div>
      {onRetry ? (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={14} />
          Retry
        </button>
      ) : null}
    </div>
  );
}
