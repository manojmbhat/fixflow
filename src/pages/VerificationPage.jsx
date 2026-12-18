import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getIncidentById, getIncidents, verifyIncident } from '../services/api';
import { CATEGORY_LABELS, formatDateTime } from '../utils/constants';
import { StatusBadge } from '../components/StatusBadge';
import { StatusTimeline } from '../components/StatusTimeline';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../components/StateViews';

export function VerificationPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [queue, setQueue] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  const role = user?.role || 'citizen';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const all = await getIncidents();
      let ready = all.filter(
        (i) => i.status === 'Ready for Verification' && !i.linkedToIncidentId
      );

      // Citizens see only their own reported incidents ready for verification
      if (role === 'citizen') {
        ready = ready.filter((i) => i.reporterId === user?.id);
      }

      setQueue(ready);

      if (id) {
        const direct = await getIncidentById(id);
        setSelected(direct || ready[0] || null);
      } else {
        setSelected(ready[0] || null);
      }
    } catch (err) {
      setError(err.message || 'Could not load verification queue.');
    } finally {
      setLoading(false);
    }
  }, [id, role, user?.id]);

  useEffect(() => {
    load();
    window.addEventListener('fixflow:data-reset', load);
    return () => window.removeEventListener('fixflow:data-reset', load);
  }, [load]);

  if (role === 'worker') {
    return (
      <section className="page-section">
        <div className="container">
          <EmptyState
            icon={Lock}
            title="Verification is restricted to Citizens and Reviewers"
            description="Field workers submit completion photos in My Tasks. Independent Reviewers or the original Citizen verify the repair."
            action={
              <Link to="/worker/tasks" className="btn btn-primary">
                Go to My Tasks
              </Link>
            }
          />
        </div>
      </section>
    );
  }

  const isAdminReadOnly = role === 'admin';
  const isCitizenOwnIncident =
    role === 'citizen' && selected && selected.reporterId === user?.id;
  const canTakeAction =
    selected &&
    selected.status === 'Ready for Verification' &&
    !selected.linkedToIncidentId &&
    (role === 'reviewer' || isCitizenOwnIncident);

  const handleConfirm = async () => {
    if (!canTakeAction) return;
    setBusy(true);
    setValidationError('');
    setFeedback('');
    try {
      await verifyIncident(selected.id, { decision: 'confirm' }, user);
      setFeedback(`Incident #${selected.id} confirmed and marked Resolved.`);
      setShowRejectBox(false);
      setRejectReason('');
      await load();
      if (id) navigate('/verify', { replace: true });
    } catch (err) {
      setValidationError(err.message || 'Could not confirm resolution.');
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!canTakeAction) return;
    if (rejectReason.trim().length < 5) {
      setValidationError('Please enter a specific rejection reason (at least 5 characters).');
      return;
    }
    setBusy(true);
    setValidationError('');
    setFeedback('');
    try {
      await verifyIncident(
        selected.id,
        { decision: 'reject', reason: rejectReason },
        user
      );
      setFeedback(
        `Incident #${selected.id} rejected & reopened — returned to Assigned for ${selected.assignedWorkerName} with your reason pinned.`
      );
      setShowRejectBox(false);
      setRejectReason('');
      await load();
      if (id) navigate('/verify', { replace: true });
    } catch (err) {
      setValidationError(err.message || 'Could not reject repair.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Repair Verification</h1>
            <p className="page-subtitle">
              Compare the citizen’s initial report photo against the worker’s completion photo before
              closing an incident.
            </p>
          </div>
          {isAdminReadOnly ? (
            <span className="callout callout-info" style={{ padding: '8px 14px' }}>
              <Eye size={16} />
              Admin Read-Only View (Confirm/Reject disabled)
            </span>
          ) : null}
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
        ) : !selected ? (
          <EmptyState
            icon={ShieldCheck}
            title="No repairs awaiting your verification"
            description={
              role === 'citizen'
                ? 'None of your reported issues are currently in Ready for Verification.'
                : 'All submitted repairs have been verified.'
            }
            action={
              role === 'citizen' ? (
                <Link to="/my-reports" className="btn btn-secondary">
                  View My Reports
                </Link>
              ) : (
                <Link to="/dashboard" className="btn btn-primary">
                  Open City Dashboard
                </Link>
              )
            }
          />
        ) : (
          <div className="split-layout">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {queue.length > 0 ? (
                <div className="chip-row" role="group" aria-label="Repairs ready for verification">
                  {queue.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`filter-chip ${selected.id === item.id ? 'active' : ''}`}
                      onClick={() => {
                        setSelected(item);
                        setShowRejectBox(false);
                        setValidationError('');
                      }}
                    >
                      #{item.id} · {item.neighborhood}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="card card-padded">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                    marginBottom: 14,
                  }}
                >
                  <div>
                    <div className="meta-row" style={{ marginBottom: 4 }}>
                      <span className="mono">Incident #{selected.id}</span>
                      <span>•</span>
                      <span>{CATEGORY_LABELS[selected.category]}</span>
                      <span>•</span>
                      <span>{selected.neighborhood}</span>
                    </div>
                    <h2 style={{ fontSize: '1.25rem' }}>{selected.title}</h2>
                  </div>
                  <StatusBadge status={selected.status} />
                </div>

                <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
                  {selected.description}
                </p>

                <div className="grid-2" style={{ marginBottom: 16 }}>
                  <div
                    style={{
                      border: '1px solid var(--border-default)',
                      borderRadius: 'var(--radius-md)',
                      padding: 12,
                      background: 'var(--bg-canvas)',
                    }}
                  >
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
                      BEFORE — Citizen Report ({selected.reporterName})
                    </div>
                    {selected.beforePhoto ? (
                      <img
                        src={selected.beforePhoto}
                        alt="Before repair condition"
                        style={{
                          width: '100%',
                          aspectRatio: '16 / 9',
                          objectFit: 'contain',
                          background: 'var(--bg-subtle)',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      />
                    ) : (
                      <p className="field-hint">No before photo available.</p>
                    )}
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 8 }}>
                      Reported {formatDateTime(selected.createdAt)}
                    </div>
                  </div>

                  <div
                    style={{
                      border: '1px solid var(--success-border)',
                      borderRadius: 'var(--radius-md)',
                      padding: 12,
                      background: 'var(--success-soft)',
                    }}
                  >
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--success-hover)', marginBottom: 8 }}>
                      AFTER — Crew Completion ({selected.assignedWorkerName || 'Field Crew'})
                    </div>
                    {selected.afterPhoto ? (
                      <img
                        src={selected.afterPhoto}
                        alt="After repair completion"
                        style={{
                          width: '100%',
                          aspectRatio: '16 / 9',
                          objectFit: 'contain',
                          background: 'var(--bg-subtle)',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      />
                    ) : (
                      <p className="field-hint">No completion photo uploaded yet.</p>
                    )}
                    <p style={{ fontSize: '0.86rem', color: 'var(--text-primary)', marginTop: 8 }}>
                      <strong>Crew note:</strong> {selected.completionNote || '—'}
                    </p>
                  </div>
                </div>

                {canTakeAction ? (
                  <div
                    style={{
                      paddingTop: 14,
                      borderTop: '1px solid var(--border-default)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                    }}
                  >
                    {validationError ? (
                      <div className="callout callout-danger" role="alert">
                        {validationError}
                      </div>
                    ) : null}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                      <button
                        type="button"
                        className="btn btn-success"
                        disabled={busy}
                        onClick={handleConfirm}
                      >
                        <CheckCircle2 size={16} />
                        Confirm Resolution
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={busy}
                        onClick={() => setShowRejectBox((v) => !v)}
                      >
                        <XCircle size={16} />
                        Reject Fix
                      </button>
                    </div>

                    {showRejectBox ? (
                      <form onSubmit={handleReject} className="form-stack" style={{ marginTop: 6 }}>
                        <div className="form-field">
                          <label htmlFor="reject-reason" className="form-label">
                            Rejection Reason <span className="required-mark">*</span>
                          </label>
                          <textarea
                            id="reject-reason"
                            className="textarea"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Explain what remains incomplete or unsafe so the worker can fix it..."
                            aria-invalid={Boolean(validationError)}
                            required
                          />
                        </div>
                        <div>
                          <button type="submit" className="btn btn-danger btn-sm" disabled={busy}>
                            Confirm Rejection &amp; Return to Worker
                          </button>
                        </div>
                      </form>
                    ) : null}
                  </div>
                ) : (
                  <div className="callout callout-info">
                    {isAdminReadOnly
                      ? 'Admins inspect verification in read-only mode. Only the reporting Citizen or an independent Reviewer can confirm or reject.'
                      : 'This incident is not currently awaiting your verification action.'}
                  </div>
                )}
              </div>
            </div>

            <div className="card card-padded">
              <h2 style={{ fontSize: '1.08rem', marginBottom: 14 }}>Audit &amp; Status History</h2>
              <StatusTimeline history={selected.history} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
