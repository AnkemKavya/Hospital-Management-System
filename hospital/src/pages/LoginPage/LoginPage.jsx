import './LoginPage.css';

function LoginPage({ onLogin }) {
  return (
    <div className="login-screen">
      <div className="login-hero">
        <div className="login-brand">
          <div className="brand-badge small">❤</div>
          <span>Medix HMS</span>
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

      <div className="login-panel">
        <h2>Welcome back</h2>
        <p>Sign in to your administrator account</p>

        <label className="field-label">EMAIL ADDRESS</label>
        <div className="input-shell">
          <input type="email" value="admin@medixhospital.com" readOnly />
        </div>

        <div className="field-row">
          <label className="field-label">PASSWORD</label>
          <button type="button" className="link-button">Forgot password?</button>
        </div>
        <div className="input-shell">
          <input type="password" value="••••••••" readOnly />
        </div>

        <label className="remember-row">
          <input type="checkbox" defaultChecked />
          <span>Remember me</span>
        </label>

        <button className="login-btn" onClick={onLogin}>Sign In</button>

        <div className="security-note">Protected by end-to-end encryption · HIPAA compliant</div>
      </div>
    </div>
  );
}

export default LoginPage;
