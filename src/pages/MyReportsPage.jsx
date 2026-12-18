import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Link2, MapPin, PlusCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getIncidents } from '../services/api';
import { CATEGORY_LABELS, STATUSES, formatShortDate } from '../utils/constants';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../components/StateViews';

export function MyReportsPage() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [allIncidents, setAllIncidents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showAllCommunity, setShowAllCommunity] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getIncidents();
      setAllIncidents(data);
      setIncidents(showAllCommunity ? data : data.filter((i) => i.reporterId === user?.id));
    } catch (err) {
      setError(err.message || 'Failed to load your reports.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, showAllCommunity]);

  useEffect(() => {
    load();
    window.addEventListener('fixflow:data-reset', load);
    return () => window.removeEventListener('fixflow:data-reset', load);
  }, [load]);

  const getEffectiveStatus = (inc) => {
    if (!inc.linkedToIncidentId) return inc.status;
    const primary = allIncidents.find((p) => p.id === inc.linkedToIncidentId);
    return primary ? primary.status : inc.status;
  };

  const filtered = incidents.filter((inc) => {
    if (statusFilter === 'ALL') return true;
    return getEffectiveStatus(inc) === statusFilter;
  });

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {showAllCommunity ? 'Nagarabhavi (560072) Citizen Reports' : 'My Reports'}
            </h1>
            <p className="page-subtitle">
              Track every civic issue you submitted from initial review through verified completion.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowAllCommunity((v) => !v)}
            >
              {showAllCommunity ? 'Show Only Mine' : 'View All Nagarabhavi Reports'}
            </button>
            <Link to="/report" className="btn btn-primary">
              <PlusCircle size={16} />
              Report New Issue
            </Link>
          </div>
        </div>

        <div className="chip-row" style={{ marginBottom: 20 }} role="group" aria-label="Filter by status">
          <button
            type="button"
            className={`filter-chip ${statusFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => setStatusFilter('ALL')}
          >
            All ({incidents.length})
          </button>
          {STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              className={`filter-chip ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : error ? (
          <ErrorBanner message={error} onRetry={load} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No reports match this filter"
            description="Submit a new civic issue or clear the status filter to see your tracked reports."
            action={
              <Link to="/report" className="btn btn-primary">
                Report an Issue
              </Link>
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {filtered.map((inc) => {
              const effectiveStatus = getEffectiveStatus(inc);
              const canCitizenVerify =
                user?.role === 'citizen' &&
                inc.reporterId === user.id &&
                !inc.linkedToIncidentId &&
                effectiveStatus === 'Ready for Verification';

              return (
                <article key={inc.id} className="card card-padded card-interactive">
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 12,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 240 }}>
                      <div className="meta-row" style={{ marginBottom: 6 }}>
                        <span className="mono">#{inc.id}</span>
                        <span>•</span>
                        <span>{CATEGORY_LABELS[inc.category] || inc.category}</span>
                        <span>•</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={13} />
                          {inc.neighborhood}
                        </span>
                        <span>•</span>
                        <span>Reported {formatShortDate(inc.createdAt)}</span>
                      </div>

                      <h2 style={{ fontSize: '1.12rem', marginBottom: 6 }}>
                        <Link to={`/incidents/${inc.id}`} style={{ color: 'var(--text-primary)' }}>
                          {inc.title}
                        </Link>
                      </h2>
                      <p style={{ fontSize: '0.91rem', color: 'var(--text-secondary)' }}>
                        {inc.description}
                      </p>

                      {inc.linkedToIncidentId ? (
                        <div className="callout callout-info" style={{ marginTop: 12, padding: '10px 12px' }}>
                          <Link2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                          <span>
                            Your report was consolidated as <strong>Linked to Incident #{inc.linkedToIncidentId}</strong>.
                            You are viewing live repair updates from the primary incident.
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-end',
                        gap: 10,
                      }}
                    >
                      <StatusBadge
                        status={effectiveStatus}
                        linkedToId={inc.linkedToIncidentId}
                      />
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {canCitizenVerify ? (
                          <Link to={`/verify/${inc.id}`} className="btn btn-success btn-sm">
                            Verify Fix
                          </Link>
                        ) : null}
                        <Link to={`/incidents/${inc.id}`} className="btn btn-secondary btn-sm">
                          View Timeline
                          <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
