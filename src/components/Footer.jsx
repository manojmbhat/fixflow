import { Link } from 'react-router-dom';
import { resetDemoData } from '../services/api';
import './Footer.css';

export function Footer() {
  const handleReset = async () => {
    await resetDemoData();
    window.dispatchEvent(new CustomEvent('fixflow:data-reset'));
  };

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>FixFlow</strong> — From Problem Detection
          to Verified Resolution
        </div>
        <div className="footer-note">
          <span>Academic prototype, not an official municipal service.</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link to="/login">Demo Sign-in</Link>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
            Reset Demo Data
          </button>
        </div>
      </div>
    </footer>
  );
}
