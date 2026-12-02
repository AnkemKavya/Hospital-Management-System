import { useState } from 'react';
import { useHospital } from '../../context/HospitalContext';
import './LoginPage.css';

function LoginPage() {
  const {
    authenticate,
    resetAccountPassword,
    availableLoginAccounts,
    settings,
  } = useHospital();

  const [selectedAccountId, setSelectedAccountId] = useState('ACC-ADMIN');
  const [email, setEmail] = useState('admin@medixhospital.com');
  const [password, setPassword] = useState('Medix@2026');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetFeedback, setResetFeedback] = useState('');

  const adminAccounts = availableLoginAccounts.filter((a) => a.role === 'Administrator' || a.role === 'Manager');
  const doctorAccounts = availableLoginAccounts.filter((a) => a.role === 'Doctor');
  const staffAccounts = availableLoginAccounts.filter((a) => a.role !== 'Administrator' && a.role !== 'Manager' && a.role !== 'Doctor');

  const handleAccountSelect = (accountId) => {
    setSelectedAccountId(accountId);
    setErrorMsg('');
    const found = availableLoginAccounts.find((a) => a.id === accountId);
    if (found) {
      setEmail(found.email);
      setPassword('Medix@2026');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    const res = await authenticate({ email, password });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetFeedback('');
    setSubmitting(true);
    const res = await resetAccountPassword(resetEmail, resetPassword);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setErrorMsg('');
    setResetFeedback(`Password updated for ${resetEmail}. You can now sign in.`);
    setResetMode(false);
    setEmail(resetEmail);
    setPassword(resetPassword);
    setResetPassword('');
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

        <div className="login-footer">© 2026 {settings.hospital.name || 'Medix HMS'}. All rights reserved.</div>
      </div>

      {!resetMode ? (
        <form className="login-panel" onSubmit={handleSubmit}>
          <h2>Welcome back</h2>
          <p>Sign in with your individual doctor, staff, or administrator credentials</p>

          <label className="field-label" htmlFor="login-account">USER ACCOUNT</label>
          <div className="input-shell">
            <select
              id="login-account"
              className="login-role-select"
              value={selectedAccountId}
              onChange={(e) => handleAccountSelect(e.target.value)}
            >
              <optgroup label="Administrator">
                {adminAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} — {acc.role}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Doctors">
                {doctorAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} — {acc.designation}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Hospital Staff">
                {staffAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} — {acc.designation} ({acc.role})
                  </option>
                ))}
              </optgroup>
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
              onClick={() => {
                setErrorMsg('');
                setResetEmail(email);
                setResetMode(true);
              }}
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

          {errorMsg ? <div className="hms-form-error" style={{ marginBottom: '12px' }}>{errorMsg}</div> : null}
          {resetFeedback ? <div className="login-reset-hint">{resetFeedback}</div> : null}

          <label className="remember-row">
            <input type="checkbox" defaultChecked />
            <span>Remember me</span>
          </label>

          <button type="submit" className="login-btn" disabled={submitting}>
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>

          <div className="security-note">Protected by role-based access control · HIPAA compliant</div>
        </form>
      ) : (
        <form className="login-panel" onSubmit={handleResetSubmit}>
          <h2>Reset Password</h2>
          <p>Enter your registered hospital email and choose a new password</p>

          <label className="field-label" htmlFor="reset-email">REGISTERED EMAIL</label>
          <div className="input-shell">
            <input
              id="reset-email"
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              required
            />
          </div>

          <label className="field-label" htmlFor="reset-pass">NEW PASSWORD (MIN 8 CHARS)</label>
          <div className="input-shell">
            <input
              id="reset-pass"
              type="password"
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              required
            />
          </div>

          {errorMsg ? <div className="hms-form-error" style={{ marginBottom: '12px' }}>{errorMsg}</div> : null}

          <button type="submit" className="login-btn">Update Password</button>
          <div style={{ marginTop: '12px', textAlign: 'center' }}>
            <button type="button" className="link-button" onClick={() => { setResetMode(false); setErrorMsg(''); }}>
              Back to Sign In
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default LoginPage;
