import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, Lock, MapPin, RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardMetrics } from '../services/api';
import { CATEGORIES, CATEGORY_LABELS, DETECTION_CONFIG, STATUSES } from '../utils/constants';
import { IncidentMap } from '../components/IncidentMap';
import { ErrorBanner, LoadingSkeleton } from '../components/StateViews';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [metrics, setMetrics] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const role = user?.role || 'citizen';
  const isAuthorized = role === 'admin' || role === 'reviewer';

  const load = useCallback(async () => {
    if (!isAuthorized) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await getDashboardMetrics();
      setMetrics(data);
    } catch (err) {
      setError(err.message || 'Could not load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, [isAuthorized]);

  useEffect(() => {
    load();
    window.addEventListener('fixflow:data-reset', load);
    return () => window.removeEventListener('fixflow:data-reset', load);
  }, [load]);

  if (!isAuthorized) {
    return (
      <section className="page-section">
        <div className="container">
          <div className="card card-padded" style={{ textAlign: 'center', padding: '44px 24px' }}>
            <div
              style={{
                width: 48,
                height: 48,
                margin: '0 auto 12px',
                borderRadius: 12,
                background: 'var(--bg-subtle)',
                display: 'grid',
                placeItems: 'center',
                color: 'var(--text-muted)',
              }}
            >
              <Lock size={22} />
            </div>
            <h1 className="page-title" style={{ fontSize: '1.35rem' }}>
              Dashboard Restricted to Admin &amp; Reviewer
            </h1>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '50ch', margin: '8px auto 18px' }}>
              Use the demo role switcher in the top bar to switch to Admin or Reviewer, or continue
              in your current role workspace.
            </p>
            <Link
              to={role === 'worker' ? '/worker/tasks' : '/my-reports'}
              className="btn btn-primary"
            >
              Return to My Workspace
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const filteredIncidents = (metrics?.incidents || []).filter((inc) => {
    if (statusFilter !== 'ALL' && inc.status !== statusFilter) return false;
    if (categoryFilter !== 'ALL' && inc.category !== categoryFilter) return false;
    return true;
  });

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Nagarabhavi (560072) Infrastructure Dashboard</h1>
            <p className="page-subtitle">
              Incident distribution across Nagarabhavi PIN 560072 colored by live status, resolution
              time averages, and recurring local hotspots.
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : error ? (
          <ErrorBanner message={error} onRetry={load} />
        ) : metrics ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div className="grid-4">
              <div className="card card-padded">
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Avg. Resolution Time
                </div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: 4 }}>
                  {metrics.avgResolutionHours} hrs
                </div>
                <div className="field-hint">Across {metrics.resolvedCount} verified fixes</div>
              </div>

              <div className="card card-padded">
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Verified Resolved
                </div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: 4, color: 'var(--success-hover)' }}>
                  {metrics.resolvedCount}
                </div>
                <div className="field-hint">Of {metrics.totalCount} unique incidents</div>
              </div>

              <div className="card card-padded">
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Open Backlog
                </div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: 4 }}>
                  {metrics.openCount}
                </div>
                <div className="field-hint">Awaiting review, assigned, or in repair</div>
              </div>

              <div className="card card-padded">
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Awaiting Verification
                </div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: 4, color: 'var(--status-verify-text)' }}>
                  {metrics.awaitingVerificationCount}
                </div>
                <div className="field-hint">Ready for before/after check</div>
              </div>
            </div>

            {/* Category Resolution Cards */}
            <div className="grid-4">
              {CATEGORIES.map((cat) => {
                const hrs = metrics.avgByCategoryHours[cat.id];
                return (
                  <div key={cat.id} className="card card-padded" style={{ padding: '14px 16px' }}>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {cat.label} Avg. Time
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 4 }}>
                      {hrs != null ? `${hrs} hrs` : 'No closed yet'}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="split-layout">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="chip-row" role="group" aria-label="Filter map by status">
                  <button
                    type="button"
                    className={`filter-chip ${statusFilter === 'ALL' ? 'active' : ''}`}
                    onClick={() => {
                      setStatusFilter('ALL');
                      setSelectedId(null);
                    }}
                  >
                    All Statuses ({metrics.incidents.length})
                  </button>
                  {STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`filter-chip ${statusFilter === st ? 'active' : ''}`}
                      onClick={() => {
                        setStatusFilter(st);
                        setSelectedId(null);
                      }}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="chip-row" role="group" aria-label="Filter map by category">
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
                </div>

                <IncidentMap
                  incidents={filteredIncidents}
                  selectedId={selectedId}
                  onSelectIncident={(inc) => navigate(`/incidents/${inc.id}`)}
                  height={440}
                  toolbarTitle={`Showing ${filteredIncidents.length} Nagarabhavi (560072) incidents`}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div className="card card-padded">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <Flame size={18} color="var(--danger)" />
                    <h2 style={{ fontSize: '1.1rem' }}>Hotspot Grid (~100 m × Category)</h2>
                  </div>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                    Grouped by rounded coordinates (~100 m grid) and category. Click a hotspot to
                    focus the map.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {metrics.recurringLocations.map((loc) => (
                      <button
                        key={loc.gridKey}
                        type="button"
                        className="card card-interactive"
                        style={{
                          padding: '12px 14px',
                          textAlign: 'left',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                        }}
                        onClick={() => {
                          setStatusFilter('ALL');
                          setCategoryFilter(loc.category);
                          setSelectedId(loc.latestIncidentId);
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <MapPin size={14} color="var(--primary)" />
                            {loc.categoryLabel} · {loc.neighborhood}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 3 }}>
                            <span className="mono">
                              Grid ({loc.gridLat.toFixed(3)}, {loc.gridLng.toFixed(3)})
                            </span>{' '}
                            • {loc.openCount} open
                            {loc.recurrenceCount > 0 ? ` • ${loc.recurrenceCount} recurrence` : ''}
                          </div>
                        </div>
                        <span
                          className="mono"
                          style={{
                            padding: '4px 10px',
                            borderRadius: 'var(--radius-pill)',
                            background: 'var(--bg-subtle)',
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {loc.count} {loc.count === 1 ? 'report' : 'reports'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="card card-padded">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <RotateCcw size={18} color="var(--warning)" />
                    <h2 style={{ fontSize: '1.08rem' }}>
                      Possible Recurrences ({metrics.recurrenceIncidents?.length || 0})
                    </h2>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                    Active same-category reports within{' '}
                    <strong>{DETECTION_CONFIG.recurrenceRadiusMeters} m</strong> of an incident
                    resolved in the past <strong>{DETECTION_CONFIG.recurrenceWindowDays} days</strong>.
                  </p>
                  {metrics.recurrenceIncidents?.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {metrics.recurrenceIncidents.map((inc) => (
                        <div
                          key={inc.id}
                          className="callout callout-warning"
                          style={{ padding: '10px 12px', flexDirection: 'column', gap: 4 }}
                        >
                          <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                            <Link to={`/incidents/${inc.id}`}>
                              #{inc.id} · {inc.title}
                            </Link>
                          </div>
                          <div style={{ fontSize: '0.82rem' }}>
                            Possible recurrence of{' '}
                            <Link
                              to={`/incidents/${inc.possibleRecurrenceOfId}`}
                              style={{ fontWeight: 700 }}
                            >
                              Incident #{inc.possibleRecurrenceOfId}
                            </Link>{' '}
                            ({CATEGORY_LABELS[inc.category]} • {inc.neighborhood})
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="field-hint">No possible recurrences flagged currently.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
