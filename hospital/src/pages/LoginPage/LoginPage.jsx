import { useState } from 'react';
import { useHospital } from '../../context/HospitalContext';
import './LoginPage.css';

function LoginPage() {
  const { login, settings } = useHospital();
  const [selectedRole, setSelectedRole] = useState('Administrator');
  const [email, setEmail] = useState(settings.profile.email || 'admin@medixhospital.com');
  const [password, setPassword] = useState('••••••••');
  const [resetHint, setResetHint] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    login(selectedRole);
  };

  return (
    <div className="login-screen">
      <div className="login-hero">
        <div className="login-brand">
          <div className="brand-badge small">{settings.hospital.logoText || '❤'}</div>
          <span>{settings.hospital.name || 'Medix HMS'}</span>
        </div>

        <h1>
          Streamlined
          <br />
          hospital care,
          <br />
          unified platform.
        </h1>

        <p>
          Manage patients, staff, billing, pharmacy, and diagnostics from a single, secure interface designed for modern healthcare.
        </p>

        <div className="hero-grid">
          <div className="hero-card">
            <strong>12,400+</strong>
            <span>Patients Managed</span>
          </div>
          <div className="hero-card">
            <strong>340+</strong>
            <span>Doctors on Platform</span>
          </div>
          <div className="hero-card">
            <strong>800+</strong>
            <span>Daily Appointments</span>
          </div>
          <div className="hero-card">
            <strong>99.97%</strong>
            <span>Uptime SLA</span>
          </div>
        </div>

        <div className="login-footer">© 2026 Medix Hospital Management System. All rights reserved.</div>
      </div>

      <form className="login-panel" onSubmit={handleSubmit}>
        <h2>Welcome back</h2>
        <p>Sign in to your {selectedRole.toLowerCase()} account</p>

        <label className="field-label" htmlFor="login-role">APPLICATION ROLE</label>
        <div className="input-shell">
          <select
            id="login-role"
            className="login-role-select"
            value={selectedRole}
            onChange={(e) => {
              const nextRole = e.target.value;
              setSelectedRole(nextRole);
              if (nextRole === 'Manager') setEmail('manager@medixhospital.in');
              else if (nextRole === 'Employee') setEmail('staff@medixhospital.in');
              else setEmail(settings.profile.email || 'admin@medixhospital.com');
            }}
          >
            <option value="Administrator">Admin Application (Administrator)</option>
            <option value="Manager">Manager Application (Hospital Manager)</option>
            <option value="Employee">Employee Application (Medical Staff)</option>
          </select>
        </div>

        <label className="field-label" htmlFor="login-email">EMAIL ADDRESS</label>
        <div className="input-shell">
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="field-row">
          <label className="field-label" htmlFor="login-password">PASSWORD</label>
          <button
            type="button"
            className="link-button"
            onClick={() =>
              setResetHint(`Password recovery instructions sent to ${email}.`)
            }
          >
            Forgot password?
          </button>
        </div>
        <div className="input-shell">
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {resetHint ? <div className="login-reset-hint">{resetHint}</div> : null}

        <label className="remember-row">
          <input type="checkbox" defaultChecked />
          <span>Remember me</span>
        </label>

        <button type="submit" className="login-btn">Sign In</button>

        <div className="security-note">Protected by end-to-end encryption · HIPAA compliant</div>
      </form>
    </div>
  );
}

export default LoginPage;
