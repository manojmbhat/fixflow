import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  HardHat,
  Lightbulb,
  MapPin,
  TriangleAlert,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getPublicStats } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import './LandingPage.css';

const WORKFLOW_STEPS = [
  {
    step: 1,
    title: 'Report',
    desc: 'Citizens pin the fault inside Nagarabhavi (560072), attach a photo, and submit in under a minute.',
    icon: MapPin,
  },
  {
    step: 2,
    title: 'Assign',
    desc: 'Admins review incoming tickets, merge duplicate reports, and dispatch the right field crew.',
    icon: ClipboardCheck,
  },
  {
    step: 3,
    title: 'Repair',
    desc: 'Field workers accept tasks, post live site progress, and upload completion evidence.',
    icon: Wrench,
  },
  {
    step: 4,
    title: 'Verify',
    desc: 'Reviewers or the reporting citizen compare before/after photos to confirm or reopen.',
    icon: CheckCircle2,
  },
];

const ISSUE_CATEGORIES = [
  {
    title: 'Streetlights',
    desc: 'Dark poles, flickering luminaires, and damaged feeder cables.',
    icon: Lightbulb,
  },
  {
    title: 'Footpaths',
    desc: 'Broken kerb slabs, missing pavers, and unsafe pedestrian drops.',
    icon: HardHat,
  },
  {
    title: 'Potholes',
    desc: 'Road craters, sunken utility covers, and monsoon surface erosion.',
    icon: TriangleAlert,
  },
  {
    title: 'Water Leaks',
    desc: 'Burst supply pipes, leaking valve chambers, and broken meters.',
    icon: Droplets,
  },
];

export function LandingPage() {
  const { switchRole } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      getPublicStats().then((data) => {
        if (active) setStats(data);
      });
    };
    load();
    window.addEventListener('fixflow:data-reset', load);
    return () => {
      active = false;
      window.removeEventListener('fixflow:data-reset', load);
    };
  }, []);

  const handleCitizenReport = () => {
    switchRole('citizen');
    navigate('/report');
  };

  return (
    <div>
      <section className="hero-section">
        <div className="container">
          <div className="hero-grid">
            <div>
              <div className="hero-kicker">
                <span>Nagarabhavi (PIN 560072) Civic Infrastructure Prototype</span>
              </div>
              <h1 className="hero-title">
                FixFlow: From Problem Detection to Verified Resolution
              </h1>
              <p className="hero-copy">
                Report broken streetlights, damaged footpaths, potholes, and water leaks in
                seconds. Every ticket is tracked openly across review, field repair, and
                before/after verification.
              </p>
              <div className="hero-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={handleCitizenReport}
                >
                  Report an Issue
                  <ArrowRight size={18} />
                </button>
                <Link to="/login" className="btn btn-secondary btn-lg">
                  Explore Demo Roles
                </Link>
              </div>
            </div>

            <div className="hero-preview-card" aria-label="Sample incident lifecycle preview">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span className="mono" style={{ color: 'var(--text-muted)' }}>
                  Incident #108 · Dr. AIT / Nagarabhavi (560072)
                </span>
                <StatusBadge status="Ready for Verification" />
              </div>
              <h2 style={{ fontSize: '1.15rem' }}>
                Broken footpath railing &amp; missing paver blocks near Dr. AIT
              </h2>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Re-laid 14 interlocking concrete slabs, compacted sand bed, and flushed kerb
                joint. Ready for citizen or reviewer sign-off.
              </p>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 8,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-default)',
                  fontSize: '0.82rem',
                  color: 'var(--text-muted)',
                }}
              >
                <span>Assigned: Karthik Gowda</span>
                <span>•</span>
                <span>4 timeline updates</span>
              </div>
            </div>
          </div>

          <div className="stats-strip" aria-label="Public resolution summary">
            <div className="stat-tile">
              <div className="stat-value">
                {stats ? stats.resolvedCount : '—'}
              </div>
              <div className="stat-label">Verified Resolved Issues</div>
            </div>
            <div className="stat-tile">
              <div className="stat-value">
                {stats ? `${stats.avgResolutionHours} hrs` : '—'}
              </div>
              <div className="stat-label">Average Resolution Time</div>
            </div>
            <div className="stat-tile">
              <div className="stat-value">
                {stats ? stats.totalReports : '—'}
              </div>
              <div className="stat-label">Active &amp; Closed Civic Reports</div>
            </div>
          </div>
        </div>
      </section>

      <section className="steps-section">
        <div className="container">
          <h2 className="section-heading">How FixFlow Works</h2>
          <p className="section-subheading">
            A transparent four-step accountability loop so fixes are verified, not just marked done.
          </p>

          <div className="grid-4">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <article className="card step-card" key={item.step}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="step-number">{item.step}</span>
                    <Icon size={18} color="var(--primary)" aria-hidden="true" />
                  </div>
                  <h3 style={{ fontSize: '1.1rem' }}>{item.title}</h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{item.desc}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="steps-section" style={{ paddingTop: 12 }}>
        <div className="container">
          <h2 className="section-heading">What You Can Report</h2>
          <p className="section-subheading">
            Standardized categories help route issues straight to the responsible civic crew.
          </p>
          <div className="grid-4">
            {ISSUE_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <article className="card card-padded" key={cat.title}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: 'var(--bg-subtle)',
                      color: 'var(--primary)',
                      display: 'grid',
                      placeItems: 'center',
                      marginBottom: 12,
                    }}
                    aria-hidden="true"
                  >
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontSize: '1.05rem', marginBottom: 6 }}>{cat.title}</h3>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{cat.desc}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
