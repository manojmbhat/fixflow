import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CopyCheck, Link2, MapPin, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  dismissDuplicatePair,
  getDuplicatePairs,
  linkDuplicateIncident,
} from '../services/api';
import { CATEGORY_LABELS, DETECTION_CONFIG, formatDateTime } from '../utils/constants';
import { StatusBadge } from '../components/StatusBadge';
import { IncidentMap } from '../components/IncidentMap';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../components/StateViews';

export function DuplicateReviewPage() {
  const { user } = useAuth();
  const [pairs, setPairs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [feedback, setFeedback] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDuplicatePairs();
      setPairs(data);
    } catch (err) {
      setError(err.message || 'Could not load duplicate review queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener('fixflow:data-reset', load);
    return () => window.removeEventListener('fixflow:data-reset', load);
  }, [load]);

  const handleSameFault = async (pair) => {
    setBusyKey(pair.key);
    setFeedback('');
    try {
      await linkDuplicateIncident(pair.secondary.id, pair.primary.id, user);
      setFeedback(
        `Linked Incident #${pair.secondary.id} to primary Incident #${pair.primary.id}. Both histories preserved.`
      );
      await load();
    } catch (err) {
      setError(err.message || 'Failed to link duplicate reports.');
    } finally {
      setBusyKey('');
    }
  };

  const handleDismiss = async (pair) => {
    setBusyKey(pair.key);
    setFeedback('');
    try {
      await dismissDuplicatePair(pair.key);
      setFeedback(
        `Dismissed duplicate suggestion between #${pair.primary.id} and #${pair.secondary.id}.`
      );
      await load();
    } catch (err) {
      setError(err.message || 'Failed to dismiss duplicate suggestion.');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Duplicate Review</h1>
            <p className="page-subtitle">
              Compare nearby same-category reports within{' '}
              <strong>{DETECTION_CONFIG.duplicateRadiusMeters} m</strong> and a{' '}
              <strong>{DETECTION_CONFIG.duplicateWindowDays}-day</strong> window, ranked by
              description Jaccard similarity. Selecting &ldquo;Same fault&rdquo; links the newer
              report without deleting either history.
            </p>
          </div>
          <Link to="/admin/queue" className="btn btn-secondary">
            Back to Review Queue
          </Link>
        </div>

        {feedback ? (
          <div className="callout callout-success" role="status" style={{ marginBottom: 18 }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{feedback}</span>
          </div>
        ) : null}

        {loading ? (
          <LoadingSkeleton rows={2} height={220} />
        ) : error ? (
          <ErrorBanner message={error} onRetry={load} />
        ) : pairs.length === 0 ? (
          <EmptyState
            icon={CopyCheck}
            title="No candidate duplicate pairs"
            description="All nearby same-category incidents have been triaged or dismissed."
            action={
              <Link to="/admin/queue" className="btn btn-primary">
                Return to Review Queue
              </Link>
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {pairs.map((pair) => (
              <section key={pair.key} className="card card-padded">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: 16,
                    paddingBottom: 12,
                    borderBottom: '1px solid var(--border-default)',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                      <span className="mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>
                        Distance: ~{pair.distanceMeters} m apart
                      </span>
                      <span
                        className="mono"
                        style={{
                          padding: '3px 9px',
                          borderRadius: 'var(--radius-pill)',
                          background: 'var(--primary-soft)',
                          border: '1px solid var(--primary-border)',
                          color: 'var(--primary)',
                          fontWeight: 700,
                        }}
                      >
                        Jaccard Similarity: {pair.similarityPercent}% ({pair.similarityScore.toFixed(2)})
                      </span>
                    </div>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      Category: <strong>{CATEGORY_LABELS[pair.primary.category]}</strong> •{' '}
                      Reported {pair.windowDays} {pair.windowDays === 1 ? 'day' : 'days'} apart (≤{' '}
                      {DETECTION_CONFIG.duplicateWindowDays}-day window)
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busyKey === pair.key}
                      onClick={() => handleSameFault(pair)}
                    >
                      <Link2 size={16} />
                      Same fault (Link #{pair.secondary.id} → #{pair.primary.id})
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={busyKey === pair.key}
                      onClick={() => handleDismiss(pair)}
                    >
                      <XCircle size={16} />
                      Dismiss
                    </button>
                  </div>
                </div>

                <div className="grid-2" style={{ marginBottom: 16 }}>
                  {[
                    { label: 'Primary Report (Earlier)', item: pair.primary },
                    { label: 'Candidate Duplicate (Newer)', item: pair.secondary },
                  ].map(({ label, item }) => (
                    <article
                      key={item.id}
                      style={{
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-md)',
                        padding: 14,
                        background: 'var(--bg-canvas)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          {label} · #{item.id}
                        </span>
                        <StatusBadge status={item.status} />
                      </div>
                      <h2 style={{ fontSize: '1.05rem' }}>{item.title}</h2>
                      <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                        {item.description}
                      </p>
                      <div className="meta-row">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={13} /> {item.neighborhood}
                        </span>
                        <span>•</span>
                        <span>Reporter: {item.reporterName}</span>
                        <span>•</span>
                        <span>{formatDateTime(item.createdAt)}</span>
                      </div>
                      {item.beforePhoto ? (
                        <img
                          src={item.beforePhoto}
                          alt={`Evidence for incident #${item.id}`}
                          style={{
                            width: '100%',
                            aspectRatio: '16 / 9',
                            objectFit: 'contain',
                            background: 'var(--bg-subtle)',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--border-default)',
                          }}
                        />
                      ) : null}
                    </article>
                  ))}
                </div>

                <IncidentMap
                  incidents={[pair.primary, pair.secondary]}
                  height={250}
                  showLegend={false}
                  toolbarTitle={`Both reports mapped (#${pair.primary.id} & #${pair.secondary.id})`}
                />
              </section>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
