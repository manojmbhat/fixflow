import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Link2,
  MapPin,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { assignIncident, getIncidentById, getWorkers } from '../services/api';
import { CATEGORY_LABELS, formatDateTime } from '../utils/constants';
import { StatusBadge } from '../components/StatusBadge';
import { StatusTimeline } from '../components/StatusTimeline';
import { IncidentMap } from '../components/IncidentMap';
import { ErrorBanner, LoadingSkeleton } from '../components/StateViews';

export function IncidentDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();

  const [incident, setIncident] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, workerList] = await Promise.all([getIncidentById(id), getWorkers()]);
      if (!data) {
        setError(`Incident #${id} was not found.`);
      } else {
        setIncident(data);
        setSelectedWorkerId(data.assignedWorkerId || workerList[0]?.id || '');
      }
      setWorkers(workerList);
    } catch (err) {
      setError(err.message || 'Could not load incident details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    window.addEventListener('fixflow:data-reset', load);
    return () => window.removeEventListener('fixflow:data-reset', load);
  }, [load]);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedWorkerId) return;
    setSaving(true);
    setActionMsg('');
    try {
      const updated = await assignIncident(incident.id, selectedWorkerId, user, assignNote);
      setIncident(updated);
      setAssignNote('');
      setActionMsg(`Incident #${incident.id} assigned to ${updated.assignedWorkerName}.`);
    } catch (err) {
      setError(err.message || 'Failed to assign incident.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="page-section">
        <div className="container">
          <LoadingSkeleton rows={3} />
        </div>
      </section>
    );
  }

  if (error || !incident) {
    return (
      <section className="page-section">
        <div className="container">
          <ErrorBanner message={error || 'Incident not found.'} onRetry={load} />
        </div>
      </section>
    );
  }

  // If this report is linked as a duplicate, display the primary incident's live status & timeline
  const primary = incident.linkedPrimary || null;
  const effectiveStatus = primary ? primary.status : incident.status;
  const effectiveAfterPhoto = primary ? primary.afterPhoto : incident.afterPhoto;
  const effectiveCompletionNote = primary ? primary.completionNote : incident.completionNote;
  const canVerify =
    !primary &&
    effectiveStatus === 'Ready for Verification' &&
    (user?.role === 'reviewer' ||
      (user?.role === 'citizen' && incident.reporterId === user.id));

  const backLink =
    user?.role === 'admin'
      ? { to: '/admin/queue', label: 'Back to Review Queue' }
      : user?.role === 'worker'
        ? { to: '/worker/tasks', label: 'Back to My Tasks' }
        : user?.role === 'reviewer'
          ? { to: '/verify', label: 'Back to Verification Queue' }
          : { to: '/my-reports', label: 'Back to My Reports' };

  return (
    <section className="page-section">
      <div className="container">
        <div style={{ marginBottom: 16 }}>
          <Link to={backLink.to} className="btn btn-ghost btn-sm">
            <ArrowLeft size={15} />
            {backLink.label}
          </Link>
        </div>

        {location.state?.justCreated ? (
          <div className="callout callout-success" role="status" style={{ marginBottom: 18 }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Thank you! Incident <strong>#{incident.id}</strong> has been logged and entered{' '}
              <strong>Awaiting Review</strong>.
            </span>
          </div>
        ) : null}

        {actionMsg ? (
          <div className="callout callout-success" role="status" style={{ marginBottom: 18 }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{actionMsg}</span>
          </div>
        ) : null}

        {primary ? (
          <div className="callout callout-info" style={{ marginBottom: 18 }}>
            <Link2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Linked to Incident #{primary.id}</strong> — This duplicate report was consolidated
              with{' '}
              <Link to={`/incidents/${primary.id}`} style={{ fontWeight: 700 }}>
                Incident #{primary.id}: {primary.title}
              </Link>
              . Your own submission history is preserved below alongside the primary incident’s live
              repair timeline.
            </div>
          </div>
        ) : null}

        {incident.activeRejectionReason ? (
          <div className="callout callout-danger" style={{ marginBottom: 18 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Returned from Verification:</strong> {incident.activeRejectionReason}
            </div>
          </div>
        ) : null}

        {incident.possibleRecurrenceOfId ? (
          <div className="callout callout-warning" style={{ marginBottom: 18 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Possible recurrence of Incident #{incident.possibleRecurrenceOfId}:</strong> This{' '}
              {CATEGORY_LABELS[incident.category]?.toLowerCase()} report falls near previously resolved{' '}
              <Link to={`/incidents/${incident.possibleRecurrenceOfId}`} style={{ fontWeight: 700 }}>
                Incident #{incident.possibleRecurrenceOfId}
              </Link>
              {incident.recurrenceDistanceMeters != null
                ? ` (~${incident.recurrenceDistanceMeters} m away)`
                : ''}
              .
            </div>
          </div>
        ) : null}

        <div className="page-header">
          <div>
            <div className="meta-row" style={{ marginBottom: 8 }}>
              <span className="mono">Incident #{incident.id}</span>
              <span>•</span>
              <span>{CATEGORY_LABELS[incident.category]}</span>
              <span>•</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <MapPin size={14} /> {incident.neighborhood}
              </span>
              <span>•</span>
              <span>Reported {formatDateTime(incident.createdAt)}</span>
            </div>
            <h1 className="page-title">{incident.title}</h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <StatusBadge status={effectiveStatus} linkedToId={incident.linkedToIncidentId} />
            {canVerify ? (
              <Link to={`/verify/${incident.id}`} className="btn btn-success">
                <ShieldCheck size={16} />
                Verify Repair
              </Link>
            ) : null}
            {user?.role === 'admin' && !primary && effectiveStatus === 'Ready for Verification' ? (
              <Link to={`/verify/${incident.id}`} className="btn btn-secondary">
                View Verification (Read-only)
              </Link>
            ) : null}
          </div>
        </div>

        <div className="split-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="card card-padded">
              <h2 style={{ fontSize: '1.1rem', marginBottom: 10 }}>Incident Description</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 14 }}>
                {incident.description}
              </p>
              <div className="meta-row">
                <span>
                  Reporter: <strong>{incident.reporterName}</strong>
                </span>
                <span>•</span>
                <span>
                  Coordinates:{' '}
                  <span className="mono">
                    {incident.lat.toFixed(5)}, {incident.lng.toFixed(5)}
                  </span>
                </span>
                {incident.assignedWorkerName ? (
                  <>
                    <span>•</span>
                    <span>
                      Assigned Crew: <strong>{incident.assignedWorkerName}</strong> (
                      {incident.assignedTeam})
                    </span>
                  </>
                ) : null}
              </div>
            </div>

            <div className="card card-padded">
              <h2 style={{ fontSize: '1.1rem', marginBottom: 14 }}>Photo Evidence</h2>
              <div className={effectiveAfterPhoto ? 'grid-2' : ''}>
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                    BEFORE (Citizen Report)
                  </div>
                  {incident.beforePhoto ? (
                    <img
                      src={incident.beforePhoto}
                      alt="Reported fault before repair"
                      style={{
                        width: '100%',
                        aspectRatio: '16 / 9',
                        objectFit: 'contain',
                        background: 'var(--bg-subtle)',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-default)',
                      }}
                    />
                  ) : (
                    <p className="field-hint">No initial photo attached.</p>
                  )}
                </div>

                {effectiveAfterPhoto ? (
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--success-hover)', marginBottom: 6 }}>
                      AFTER (Worker Completion)
                    </div>
                    <img
                      src={effectiveAfterPhoto}
                      alt="Completed repair photo"
                      style={{
                        width: '100%',
                        aspectRatio: '16 / 9',
                        objectFit: 'contain',
                        background: 'var(--bg-subtle)',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-default)',
                      }}
                    />
                    {effectiveCompletionNote ? (
                      <p style={{ marginTop: 8, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                        <strong>Crew note:</strong> {effectiveCompletionNote}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            {primary ? (
              <>
                <div className="card card-padded">
                  <h2 style={{ fontSize: '1.1rem', marginBottom: 14 }}>
                    Primary Incident #{primary.id} Live Status Timeline
                  </h2>
                  <StatusTimeline history={primary.history} />
                </div>
                <div className="card card-padded">
                  <h2 style={{ fontSize: '1.1rem', marginBottom: 14 }}>
                    Your Report #{incident.id} Submission History
                  </h2>
                  <StatusTimeline history={incident.history} />
                </div>
              </>
            ) : (
              <div className="card card-padded">
                <h2 style={{ fontSize: '1.1rem', marginBottom: 14 }}>Status History Timeline</h2>
                <StatusTimeline history={incident.history} />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <IncidentMap
              incidents={[incident]}
              height={290}
              showLegend={false}
              toolbarTitle={incident.neighborhood}
            />

            {user?.role === 'admin' && !primary && effectiveStatus !== 'Resolved' ? (
              <form className="card card-padded form-stack" onSubmit={handleAssign}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <UserCheck size={18} color="var(--primary)" />
                  <h2 style={{ fontSize: '1.08rem' }}>
                    {incident.assignedWorkerId ? 'Reassign Field Crew' : 'Assign to Team / Worker'}
                  </h2>
                </div>

                <div className="form-field">
                  <label htmlFor="assign-worker" className="form-label">
                    Maintenance Crew
                  </label>
                  <select
                    id="assign-worker"
                    className="select"
                    value={selectedWorkerId}
                    onChange={(e) => setSelectedWorkerId(e.target.value)}
                  >
                    {workers.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} — {w.team}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="assign-note" className="form-label">
                    Dispatch Note (Optional)
                  </label>
                  <textarea
                    id="assign-note"
                    className="textarea"
                    style={{ minHeight: 76 }}
                    value={assignNote}
                    onChange={(e) => setAssignNote(e.target.value)}
                    placeholder="Add SLA priority or site access notes..."
                  />
                </div>

                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving
                    ? 'Saving Assignment…'
                    : incident.assignedWorkerId
                      ? 'Update Assignment'
                      : 'Assign Crew'}
                </button>
              </form>
            ) : null}

            {incident.linkedDuplicates?.length > 0 ? (
              <div className="card card-padded">
                <h2 style={{ fontSize: '1.02rem', marginBottom: 8 }}>
                  Consolidated Duplicate Reports ({incident.linkedDuplicates.length})
                </h2>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {incident.linkedDuplicates.map((dup) => (
                    <li key={dup.id} style={{ marginBottom: 4 }}>
                      <Link to={`/incidents/${dup.id}`}>
                        #{dup.id} — {dup.title}
                      </Link>{' '}
                      (by {dup.reporterName})
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
