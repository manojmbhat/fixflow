import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Camera, CheckCircle2, ImagePlus, MapPin, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { IncidentMap } from '../components/IncidentMap';
import {
  CATEGORIES,
  NAGARABHAVI_CENTER,
  NAGARABHAVI_LOCALITIES,
  NAGARABHAVI_PIN,
  PROTOTYPE_SERVICE_AREA,
  isWithinNagarabhavi,
} from '../utils/constants';
import { SAMPLE_PHOTOS } from '../mock/photos';
import { createIncident } from '../services/api';

export function ReportIssuePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [coords, setCoords] = useState(NAGARABHAVI_CENTER);
  const [category, setCategory] = useState('pothole');
  const [title, setTitle] = useState('');
  const [neighborhood, setNeighborhood] = useState(NAGARABHAVI_LOCALITIES[0]);
  const [description, setDescription] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const inServiceZone = isWithinNagarabhavi(coords.lat, coords.lng);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
        setErrors((prev) => ({ ...prev, photo: undefined }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUseSamplePhoto = () => {
    const sample = SAMPLE_PHOTOS[category]?.before || SAMPLE_PHOTOS.pothole.before;
    setPhotoPreview(sample);
    setErrors((prev) => ({ ...prev, photo: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!isWithinNagarabhavi(coords.lat, coords.lng)) {
      next.location = `Selected pin must lie inside Nagarabhavi (PIN ${NAGARABHAVI_PIN}).`;
    }
    if (title.trim().length < 5) {
      next.title = 'Enter a short summary title (at least 5 characters).';
    }
    if (description.trim().length < 15) {
      next.description = 'Describe the exact fault and impact (at least 15 characters).';
    }
    if (!photoPreview) {
      next.photo = 'Upload a photo or attach a sample scene photo for verification.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const created = await createIncident(
        {
          title,
          category,
          neighborhood,
          description,
          lat: coords.lat,
          lng: coords.lng,
          beforePhoto: photoPreview,
        },
        user
      );
      navigate(`/incidents/${created.id}`, { state: { justCreated: true } });
    } catch (err) {
      setSubmitError(err.message || 'Could not submit issue. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Report a Civic Issue — Nagarabhavi ({NAGARABHAVI_PIN})</h1>
            <p className="page-subtitle">
              Reporting is currently scoped to the Nagarabhavi postal code ({NAGARABHAVI_PIN}) zone.
              Pin the exact location inside the dashed zone and attach photo evidence.
            </p>
          </div>
          <span className="callout callout-info" style={{ padding: '8px 14px' }}>
            <MapPin size={16} />
            {PROTOTYPE_SERVICE_AREA.label}: {PROTOTYPE_SERVICE_AREA.name} (PIN {NAGARABHAVI_PIN})
          </span>
        </div>

        <div className="split-layout">
          <div>
            <IncidentMap
              mode="picker"
              pickerCoords={coords}
              onPickLocation={(next) => {
                setCoords(next);
                setErrors((prev) => ({ ...prev, location: undefined }));
              }}
              height={430}
              showLegend={false}
            />
            <p className="field-hint" style={{ marginTop: 8 }}>
              Click anywhere inside the dashed Nagarabhavi ({NAGARABHAVI_PIN}) zone or drag the pin.
              Selected:{' '}
              <span className="mono">
                {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
              </span>
            </p>

            {!inServiceZone || errors.location ? (
              <div className="callout callout-danger" role="alert" style={{ marginTop: 10 }}>
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ flex: 1 }}>
                  <strong>Outside Nagarabhavi ({NAGARABHAVI_PIN}) Zone:</strong>{' '}
                  {errors.location ||
                    `Only issues inside PIN ${NAGARABHAVI_PIN} can be reported right now.`}
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setCoords(NAGARABHAVI_CENTER);
                    setErrors((prev) => ({ ...prev, location: undefined }));
                  }}
                >
                  Snap to Nagarabhavi
                </button>
              </div>
            ) : null}
          </div>

          <form className="card card-padded form-stack" onSubmit={handleSubmit} noValidate>
            {submitError ? (
              <div className="callout callout-danger" role="alert">
                {submitError}
              </div>
            ) : null}

            <div className="form-field">
              <label htmlFor="issue-category" className="form-label">
                Category <span className="required-mark">*</span>
              </label>
              <select
                id="issue-category"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="issue-title" className="form-label">
                Issue Title <span className="required-mark">*</span>
              </label>
              <input
                id="issue-title"
                type="text"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Broken streetlight near Nagarabhavi BDA Complex"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'issue-title-err' : undefined}
              />
              {errors.title ? (
                <span id="issue-title-err" className="field-error">
                  {errors.title}
                </span>
              ) : null}
            </div>

            <div className="form-field">
              <label htmlFor="issue-neighborhood" className="form-label">
                Nagarabhavi Locality / Block (PIN {NAGARABHAVI_PIN})
              </label>
              <select
                id="issue-neighborhood"
                className="select"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
              >
                {NAGARABHAVI_LOCALITIES.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="issue-description" className="form-label">
                Description <span className="required-mark">*</span>
              </label>
              <textarea
                id="issue-description"
                className="textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe severity, hazards to commuters/pedestrians, and nearby landmarks in Nagarabhavi..."
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? 'issue-desc-err' : undefined}
              />
              {errors.description ? (
                <span id="issue-desc-err" className="field-error">
                  {errors.description}
                </span>
              ) : null}
            </div>

            <div className="form-field">
              <label htmlFor="issue-photo" className="form-label">
                Before Photo <span className="required-mark">*</span>
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <label className="btn btn-secondary btn-sm" htmlFor="issue-photo" style={{ cursor: 'pointer' }}>
                  <ImagePlus size={15} />
                  Upload Photo
                </label>
                <input
                  id="issue-photo"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handlePhotoUpload}
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleUseSamplePhoto}
                >
                  <Camera size={15} />
                  Use Sample {CATEGORIES.find((c) => c.id === category)?.label} Photo
                </button>
              </div>
              {errors.photo ? <span className="field-error">{errors.photo}</span> : null}

              {photoPreview ? (
                <div
                  style={{
                    marginTop: 8,
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={photoPreview}
                    alt="Uploaded civic issue preview"
                    style={{
                      width: '100%',
                      aspectRatio: '16 / 9',
                      maxHeight: 220,
                      objectFit: 'contain',
                      background: 'var(--bg-subtle)',
                    }}
                  />
                  <div
                    style={{
                      padding: '6px 10px',
                      fontSize: '0.8rem',
                      color: 'var(--success-hover)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      background: 'var(--success-soft)',
                    }}
                  >
                    <CheckCircle2 size={14} /> Photo attached for verification baseline
                  </div>
                </div>
              ) : null}
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting || !inServiceZone}>
              <Send size={16} />
              {submitting ? 'Submitting Report…' : 'Submit Nagarabhavi Report'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
