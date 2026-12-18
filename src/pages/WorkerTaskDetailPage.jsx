import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ImagePlus,
  Play,
  Send,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  acceptTask,
  completeTask,
  getIncidentById,
  updateTaskProgress,
} from '../services/api';
import { SAMPLE_PHOTOS } from '../mock/photos';
import { CATEGORY_LABELS, formatDateTime } from '../utils/constants';
import { StatusBadge } from '../components/StatusBadge';
import { StatusTimeline } from '../components/StatusTimeline';
import { IncidentMap } from '../components/IncidentMap';
import { ErrorBanner, LoadingSkeleton } from '../components/StateViews';

export function WorkerTaskDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const [progressNote, setProgressNote] = useState('');
  const [completionPhoto, setCompletionPhoto] = useState('');
  const [completionNote, setCompletionNote] = useState('');
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getIncidentById(id);
      if (!data) {
        setError(`Task #${id} not found.`);
      } else {
        setTask(data);
      }
    } catch (err) {
      setError(err.message || 'Could not load task.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    window.addEventListener('fixflow:data-reset', load);
    return () => window.removeEventListener('fixflow:data-reset', load);
  }, [load]);

  const handleAccept = async () => {
    setBusy(true);
    setNotice('');
    setFormError('');
    try {
      const updated = await acceptTask(task.id, user);
      setTask(updated);
      setNotice('Task accepted — status updated to In Progress.');
    } catch (err) {
      setFormError(err.message || 'Unable to accept task.');
    } finally {
      setBusy(false);
    }
  };

  const handleProgress = async (e) => {
    e.preventDefault();
    if (!progressNote.trim()) {
      setFormError('Enter a brief progress note before posting.');
      return;
    }
    setBusy(true);
    setNotice('');
    setFormError('');
    try {
      const updated = await updateTaskProgress(task.id, progressNote, user);
      setTask(updated);
      setProgressNote('');
      setNotice('Site progress update added to timeline.');
    } catch (err) {
      setFormError(err.message || 'Unable to post progress update.');
    } finally {
      setBusy(false);
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCompletionPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUseSampleAfter = () => {
    const sample = SAMPLE_PHOTOS[task.category]?.after || SAMPLE_PHOTOS.pothole.after;
    setCompletionPhoto(sample);
  };

  const handleComplete = async (e) => {
    e.preventDefault();
    if (!completionPhoto) {
      setFormError('Attach a completion photo (upload or use sample photo).');
      return;
    }
    if (completionNote.trim().length < 8) {
      setFormError('Add a completion note describing the repair performed.');
      return;
    }
    setBusy(true);
    setNotice('');
    setFormError('');
    try {
      const updated = await completeTask(
        task.id,
        { afterPhoto: completionPhoto, completionNote },
        user
      );
      setTask(updated);
      setCompletionNote('');
      setNotice('Repair submitted for verification! Reviewers and the citizen can now inspect it.');
    } catch (err) {
      setFormError(err.message || 'Unable to submit completion.');
    } finally {
      setBusy(false);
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

  if (error || !task) {
    return (
      <section className="page-section">
        <div className="container">
          <ErrorBanner message={error || 'Task not found.'} onRetry={load} />
        </div>
      </section>
    );
  }

  const canWork =
    task.status === 'Assigned' || task.status === 'In Progress' || task.status === 'Reopened';

  return (
    <section className="page-section">
      <div className="container">
        <div style={{ marginBottom: 16 }}>
          <Link to="/worker/tasks" className="btn btn-ghost btn-sm">
            <ArrowLeft size={15} />
            Back to My Tasks
          </Link>
        </div>

        {task.activeRejectionReason ? (
          <div className="callout callout-danger" role="alert" style={{ marginBottom: 18 }}>
            <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Pinned Rejection Reason (Returned from Verification):</strong>
              <p style={{ marginTop: 4 }}>{task.activeRejectionReason}</p>
            </div>
          </div>
        ) : null}

        {notice ? (
          <div className="callout callout-success" role="status" style={{ marginBottom: 18 }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{notice}</span>
          </div>
        ) : null}

        <div className="page-header">
          <div>
            <div className="meta-row" style={{ marginBottom: 6 }}>
              <span className="mono">Task #{task.id}</span>
              <span>•</span>
              <span>{CATEGORY_LABELS[task.category]}</span>
              <span>•</span>
              <span>{task.neighborhood}</span>
              <span>•</span>
              <span>Reported {formatDateTime(task.createdAt)}</span>
            </div>
            <h1 className="page-title">{task.title}</h1>
          </div>
          <StatusBadge status={task.status} />
        </div>

        <div className="split-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="card card-padded">
              <h2 style={{ fontSize: '1.08rem', marginBottom: 8 }}>Reported Fault Details</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 14 }}>{task.description}</p>
              {task.beforePhoto ? (
                <img
                  src={task.beforePhoto}
                  alt="Before repair fault evidence"
                  style={{
                    width: '100%',
                    aspectRatio: '16 / 9',
                    maxHeight: 240,
                    objectFit: 'contain',
                    background: 'var(--bg-subtle)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-default)',
                  }}
                />
              ) : null}
            </div>

            {canWork ? (
              <div className="card card-padded form-stack">
                <h2 style={{ fontSize: '1.1rem' }}>Field Crew Actions</h2>

                {formError ? (
                  <div className="callout callout-danger" role="alert">
                    {formError}
                  </div>
                ) : null}

                {task.status === 'Assigned' || task.status === 'Reopened' ? (
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--primary-soft)',
                      border: '1px solid var(--primary-border)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div>
                      <strong>Step 1: Accept Task</strong>
                      <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        Mark yourself on-site and move this task to In Progress.
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleAccept}
                      disabled={busy}
                    >
                      <Play size={15} />
                      Accept &amp; Start Repair
                    </button>
                  </div>
                ) : null}

                <form onSubmit={handleProgress} className="form-stack" style={{ paddingTop: 6 }}>
                  <div className="form-field">
                    <label htmlFor="worker-progress" className="form-label">
                      Step 2: Post Progress Update
                    </label>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <input
                        id="worker-progress"
                        type="text"
                        className="input"
                        style={{ flex: 1, minWidth: 220 }}
                        value={progressNote}
                        onChange={(e) => setProgressNote(e.target.value)}
                        placeholder="e.g., Excavated loose gravel, waiting on hot-mix truck..."
                      />
                      <button type="submit" className="btn btn-secondary" disabled={busy}>
                        Post Update
                      </button>
                    </div>
                  </div>
                </form>

                <hr style={{ border: 0, borderTop: '1px solid var(--border-default)', margin: '4px 0' }} />

                <form onSubmit={handleComplete} className="form-stack">
                  <h3 style={{ fontSize: '1rem' }}>Step 3: Submit Completion for Verification</h3>

                  <div className="form-field">
                    <label htmlFor="completion-photo" className="form-label">
                      Completion Photo <span className="required-mark">*</span>
                    </label>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <label htmlFor="completion-photo" className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                        <ImagePlus size={15} />
                        Upload After Photo
                      </label>
                      <input
                        id="completion-photo"
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={handlePhotoUpload}
                      />
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={handleUseSampleAfter}
                      >
                        <Camera size={15} />
                        Use Sample Repaired Photo
                      </button>
                    </div>
                    {completionPhoto ? (
                      <img
                        src={completionPhoto}
                        alt="Completion evidence preview"
                        style={{
                          marginTop: 8,
                          width: '100%',
                          aspectRatio: '16 / 9',
                          maxHeight: 220,
                          objectFit: 'contain',
                          background: 'var(--bg-subtle)',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-default)',
                        }}
                      />
                    ) : null}
                  </div>

                  <div className="form-field">
                    <label htmlFor="completion-note" className="form-label">
                      Completion Note <span className="required-mark">*</span>
                    </label>
                    <textarea
                      id="completion-note"
                      className="textarea"
                      value={completionNote}
                      onChange={(e) => setCompletionNote(e.target.value)}
                      placeholder="Describe materials used, safety checks, and final site condition..."
                    />
                  </div>

                  <button type="submit" className="btn btn-success" disabled={busy}>
                    <Send size={15} />
                    Submit for Verification
                  </button>
                </form>
              </div>
            ) : (
              <div className="callout callout-info">
                This task is currently <strong>{task.status}</strong>. Field edits are locked unless
                it is returned from verification.
              </div>
            )}

            <div className="card card-padded">
              <h2 style={{ fontSize: '1.08rem', marginBottom: 14 }}>Task History</h2>
              <StatusTimeline history={task.history} />
            </div>
          </div>

          <div>
            <IncidentMap
              incidents={[task]}
              height={310}
              showLegend={false}
              toolbarTitle={`${task.neighborhood} (${task.lat.toFixed(4)}, ${task.lng.toFixed(4)})`}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
