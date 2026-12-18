import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, MapPin, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getIncidents } from '../services/api';
import { CATEGORY_LABELS, formatShortDate } from '../utils/constants';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../components/StateViews';

export function WorkerTasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [showAllCrews, setShowAllCrews] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const all = await getIncidents();
      const assignedPool = all.filter((i) => i.assignedWorkerId && !i.linkedToIncidentId);
      const mine = showAllCrews
        ? assignedPool
        : assignedPool.filter((i) => i.assignedWorkerId === user?.id);
      // Pin reopened/returned tasks and active Assigned/In Progress tasks at the top
      mine.sort((a, b) => {
        const aReturned = a.activeRejectionReason ? 1 : 0;
        const bReturned = b.activeRejectionReason ? 1 : 0;
        if (aReturned !== bReturned) return bReturned - aReturned;
        if (a.status === 'Resolved' && b.status !== 'Resolved') return 1;
        if (a.status !== 'Resolved' && b.status === 'Resolved') return -1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
      setTasks(mine);
    } catch (err) {
      setError(err.message || 'Could not load worker tasks.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, showAllCrews]);

  useEffect(() => {
    load();
    window.addEventListener('fixflow:data-reset', load);
    return () => window.removeEventListener('fixflow:data-reset', load);
  }, [load]);

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {showAllCrews ? 'All Crew Tasks' : `My Tasks — ${user?.name}`}
            </h1>
            <p className="page-subtitle">
              Accept dispatched repairs, log field updates, and upload completion evidence for verification.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowAllCrews((v) => !v)}
          >
            {showAllCrews ? 'Show Only My Crew' : 'Show All Crews'}
          </button>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : error ? (
          <ErrorBanner message={error} onRetry={load} />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="No tasks assigned yet"
            description="Switch to Admin to assign an incoming incident to your crew, or toggle All Crews."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {tasks.map((task) => (
              <article key={task.id} className="card card-padded card-interactive">
                {task.activeRejectionReason ? (
                  <div className="callout callout-danger" style={{ marginBottom: 12, padding: '10px 12px' }}>
                    <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>
                      <strong>Returned from Verification:</strong> {task.activeRejectionReason}
                    </span>
                  </div>
                ) : null}

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 250 }}>
                    <div className="meta-row" style={{ marginBottom: 6 }}>
                      <span className="mono">Task #{task.id}</span>
                      <span>•</span>
                      <span>{CATEGORY_LABELS[task.category]}</span>
                      <span>•</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <MapPin size={13} /> {task.neighborhood}
                      </span>
                      <span>•</span>
                      <span>Crew: {task.assignedWorkerName}</span>
                      <span>•</span>
                      <span>{formatShortDate(task.createdAt)}</span>
                    </div>
                    <h2 style={{ fontSize: '1.08rem', marginBottom: 4 }}>
                      <Link to={`/worker/tasks/${task.id}`} style={{ color: 'var(--text-primary)' }}>
                        {task.title}
                      </Link>
                    </h2>
                    <p style={{ fontSize: '0.89rem', color: 'var(--text-secondary)' }}>
                      {task.description}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <StatusBadge status={task.status} />
                    <Link to={`/worker/tasks/${task.id}`} className="btn btn-primary btn-sm">
                      Open Task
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
