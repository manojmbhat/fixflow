import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import { DEMO_USERS } from '../mock/seedData';

function DemoQuickButtons({ onSelectRole }) {
  return (
    <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border-default)' }}>
      <p style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>
        Quick Demo Sign-in (1-click per role)
      </p>
      <div className="grid-2" style={{ gap: 10 }}>
        {ROLES.map((r) => (
          <button
            key={r.id}
            type="button"
            className="btn btn-secondary"
            style={{ justifyContent: 'flex-start', flexDirection: 'column', alignItems: 'flex-start', padding: '10px 12px', gap: 2 }}
            onClick={() => onSelectRole(r.id, r.defaultPath)}
          >
            <span style={{ fontWeight: 700, color: 'var(--primary)' }}>Demo {r.label}</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>
              {DEMO_USERS[r.id]?.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function LoginPage() {
  const { loginDemo } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('citizen');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters for demo sign-in.');
      return;
    }
    setError('');
    loginDemo(role, email);
    const target = ROLES.find((r) => r.id === role)?.defaultPath || '/';
    navigate(target);
  };

  const handleQuickDemo = (roleId, defaultPath) => {
    loginDemo(roleId);
    navigate(defaultPath);
  };

  return (
    <section className="page-section">
      <div className="container" style={{ maxWidth: 520 }}>
        <div className="card card-padded">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <LogIn size={22} color="var(--primary)" />
            <h1 className="page-title" style={{ fontSize: '1.5rem' }}>Sign in to FixFlow</h1>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: 20 }}>
            Frontend prototype authentication — sign in with any email or jump straight into a role below.
          </p>

          {error ? (
            <div className="callout callout-danger" role="alert" style={{ marginBottom: 16 }}>
              {error}
            </div>
          ) : null}

          <form className="form-stack" onSubmit={handleSubmit} autoComplete="off" noValidate>
            <div className="form-field">
              <label htmlFor="login-email" className="form-label">
                Email address <span className="required-mark">*</span>
              </label>
              <input
                id="login-email"
                type="email"
                className="input"
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav.nair@citizen.demo"
                aria-invalid={Boolean(error && (!email || !email.includes('@')))}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="login-password" className="form-label">
                Password <span className="required-mark">*</span>
              </label>
              <input
                id="login-password"
                type="password"
                className="input"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 4 characters"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="login-role" className="form-label">Role</label>
              <select
                id="login-role"
                className="select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn btn-primary">
              Sign in
            </button>
          </form>

          <p style={{ marginTop: 14, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            New to FixFlow? <Link to="/register">Create a demo account</Link>
          </p>

          <DemoQuickButtons onSelectRole={handleQuickDemo} />
        </div>
      </div>
    </section>
  );
}

export function RegisterPage() {
  const { registerDemo, loginDemo } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('citizen');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setError('Please choose a password with at least 4 characters.');
      return;
    }
    setError('');
    registerDemo({ name, email, role });
    const target = ROLES.find((r) => r.id === role)?.defaultPath || '/';
    navigate(target);
  };

  const handleQuickDemo = (roleId, defaultPath) => {
    loginDemo(roleId);
    navigate(defaultPath);
  };

  return (
    <section className="page-section">
      <div className="container" style={{ maxWidth: 520 }}>
        <div className="card card-padded">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <UserPlus size={22} color="var(--primary)" />
            <h1 className="page-title" style={{ fontSize: '1.5rem' }}>Register Demo Account</h1>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: 20 }}>
            Register locally for this session or pick a pre-configured role.
          </p>

          {error ? (
            <div className="callout callout-danger" role="alert" style={{ marginBottom: 16 }}>
              {error}
            </div>
          ) : null}

          <form className="form-stack" onSubmit={handleSubmit} autoComplete="off" noValidate>
            <div className="form-field">
              <label htmlFor="reg-name" className="form-label">
                Full Name <span className="required-mark">*</span>
              </label>
              <input
                id="reg-name"
                type="text"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Kavya Murthy"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-email" className="form-label">
                Email address <span className="required-mark">*</span>
              </label>
              <input
                id="reg-email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kavya@nagarabhavi.demo"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-password" className="form-label">
                Password <span className="required-mark">*</span>
              </label>
              <input
                id="reg-password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 4 characters"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-role" className="form-label">Role</label>
              <select
                id="reg-role"
                className="select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn btn-primary">
              Create Account &amp; Continue
            </button>
          </form>

          <p style={{ marginTop: 14, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Already have a demo account? <Link to="/login">Sign in</Link>
          </p>

          <DemoQuickButtons onSelectRole={handleQuickDemo} />
        </div>
      </div>
    </section>
  );
}
