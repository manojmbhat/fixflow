import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import { resetDemoData } from '../services/api';
import './Navbar.css';

export function Navbar({ onDataReset }) {
  const { user, switchRole } = useAuth();
  const navigate = useNavigate();
  const [resetting, setResetting] = useState(false);

  const handleRoleSwitch = (roleId) => {
    switchRole(roleId);
    const target = ROLES.find((r) => r.id === roleId);
    if (target?.defaultPath) {
      navigate(target.defaultPath);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await resetDemoData();
      onDataReset?.();
      window.dispatchEvent(new CustomEvent('fixflow:data-reset'));
    } finally {
      setResetting(false);
    }
  };

  const role = user?.role || 'citizen';

  const navItems = [];
  if (role === 'citizen') {
    navItems.push({ to: '/report', label: 'Report Issue' });
    navItems.push({ to: '/my-reports', label: 'My Reports' });
    navItems.push({ to: '/verify', label: 'Verify Fixes' });
  } else if (role === 'admin') {
    navItems.push({ to: '/admin/queue', label: 'Review Queue' });
    navItems.push({ to: '/admin/duplicates', label: 'Duplicates' });
    navItems.push({ to: '/verify', label: 'Verification' });
    navItems.push({ to: '/dashboard', label: 'Dashboard' });
  } else if (role === 'worker') {
    navItems.push({ to: '/worker/tasks', label: 'My Tasks' });
  } else if (role === 'reviewer') {
    navItems.push({ to: '/verify', label: 'Verification Queue' });
    navItems.push({ to: '/dashboard', label: 'Dashboard' });
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="navbar-logo" aria-hidden="true">
            <ShieldCheck size={20} />
          </span>
          <span>FixFlow</span>
        </Link>

        <nav className="navbar-links" aria-label="Primary navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Home
          </NavLink>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar-controls">
          <div className="role-switcher" role="group" aria-label="Demo role switcher">
            {ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`role-pill ${role === r.id ? 'active' : ''}`}
                aria-pressed={role === r.id}
                onClick={() => handleRoleSwitch(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>

          <span className="user-chip" title="Active demo profile">
            {user?.name}
          </span>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleReset}
            disabled={resetting}
            title="Restore initial 16 Nagarabhavi (560072) sample reports"
          >
            <RotateCcw size={14} />
            {resetting ? 'Resetting…' : 'Reset Demo'}
          </button>

          <Link to="/login" className="btn btn-ghost btn-sm">
            Sign in
          </Link>
        </div>
      </div>
    </header>
  );
}
