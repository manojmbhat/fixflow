import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CopyCheck, MapPin, RotateCcw, Users } from 'lucide-react';
import { getDuplicatePairs, getIncidents } from '../services/api';
import { CATEGORIES, CATEGORY_LABELS, STATUSES, formatShortDate } from '../utils/constants';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../components/StateViews';

export function AdminQueuePage() {
  const [incidents, setIncidents] = useState([]);
  const [dupCount, setDupCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState('Awaiting Review');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [recurrenceOnly, setRecurrenceOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [all, pairs] = await Promise.all([getIncidents(), getDuplicatePairs()]);
      setIncidents(all);
      setDupCount(pairs.length);
    } catch (err) {
      setError(err.message || 'Could not load admin review queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener('fixflow:data-reset', load);
    return () => window.removeEventListener('fixflow:data-reset', load);
  }, [load]);

  const filtered = incidents.filter((inc) => {
    if (statusFilter !== 'ALL' && inc.status !== statusFilter) return false;
    if (categoryFilter !== 'ALL' && inc.category !== categoryFilter) return false;
    if (recurrenceOnly && !inc.possibleRecurrenceOfId) return false;
    return true;
  });

  const awaitingCount = incidents.filter(
    (i) => i.status === 'Awaiting Review' && !i.linkedToIncidentId
  ).length;
  const recurrenceCount = incidents.filter((i) => Boolean(i.possibleRecurrenceOfId)).length;

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Admin Review Queue</h1>
            <p className="page-subtitle">
              Triage incoming citizen reports, check potential duplicates, and assign repairs to field teams.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/admin/duplicates" className="btn btn-secondary">
              <CopyCheck size={16} />
              Duplicate Review ({dupCount})
            </Link>
            <Link to="/dashboard" className="btn btn-primary">
              City Dashboard
            </Link>
          </div>
        </div>

        <div className="grid-3" style={{ marginBottom: 22 }}>
          <div className="card card-padded">
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Awaiting Triage
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 4 }}>
              {awaitingCount}
            </div>
          </div>
          <div className="card card-padded">
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Duplicate Candidates
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 4 }}>{dupCount}</div>
          </div>
          <div className="card card-padded">
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Total Incidents Tracked
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 4 }}>
              {incidents.length}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          <div className="chip-row" role="group" aria-label="Filter queue by status">
            <button
              type="button"
              className={`filter-chip ${statusFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => setStatusFilter('ALL')}
            >
              All Statuses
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

          <div className="chip-row" role="group" aria-label="Filter queue by category">
            <button
              type="button"
              className={`filter-chip ${categoryFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('ALL')}
            >
              All Categories
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`filter-chip ${categoryFilter === cat.id ? 'active' : ''}`}
                onClick={() => setCategoryFilter(cat.id)}
              >
                {cat.label}
              </button>
            ))}
            <button
              type="button"
              className={`filter-chip ${recurrenceOnly ? 'active' : ''}`}
              onClick={() => setRecurrenceOnly((v) => !v)}
            >
              <RotateCcw size={13} />
              Possible Recurrences ({recurrenceCount})
            </button>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : error ? (
          <ErrorBanner message={error} onRetry={load} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Queue is clear for this filter"
            description="No incidents match the selected status and category."
            action={
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setStatusFilter('ALL');
                  setCategoryFilter('ALL');
                }}
              >
                Show All Incidents
              </button>
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filtered.map((inc) => (
              <article key={inc.id} className="card card-padded card-interactive">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <div className="meta-row" style={{ marginBottom: 6 }}>
                      <span className="mono">#{inc.id}</span>
                      <span>•</span>
                      <span>{CATEGORY_LABELS[inc.category]}</span>
                      <span>•</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <MapPin size={13} />
                        {inc.neighborhood}
                      </span>
                      <span>•</span>
                      <span>By {inc.reporterName}</span>
                      <span>•</span>
                      <span>{formatShortDate(inc.createdAt)}</span>
                    </div>
                    <h2 style={{ fontSize: '1.08rem', marginBottom: 4 }}>
                      <Link to={`/incidents/${inc.id}`} style={{ color: 'var(--text-primary)' }}>
                        {inc.title}
                      </Link>
                    </h2>
                    <p style={{ fontSize: '0.89rem', color: 'var(--text-secondary)' }}>
                      {inc.assignedWorkerName ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Users size={14} /> Assigned to <strong>{inc.assignedWorkerName}</strong> (
                          {inc.assignedTeam})
                        </span>
                      ) : (
                        'Unassigned — awaiting crew dispatch'
                      )}
                    </p>
                    {inc.possibleRecurrenceOfId ? (
                      <div
                        className="callout callout-warning"
                        style={{ marginTop: 8, padding: '7px 11px', fontSize: '0.84rem' }}
                      >
                        <RotateCcw size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>
                          <strong>Possible recurrence of Incident #{inc.possibleRecurrenceOfId}</strong>{' '}
                          (previously resolved within 90 days) —{' '}
                          <Link to={`/incidents/${inc.possibleRecurrenceOfId}`} style={{ fontWeight: 700 }}>
                            View #{inc.possibleRecurrenceOfId}
                          </Link>
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <StatusBadge status={inc.status} linkedToId={inc.linkedToIncidentId} />
                    <Link to={`/incidents/${inc.id}`} className="btn btn-primary btn-sm">
                      Inspect &amp; Assign
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
