import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FiActivity,
  FiBox,
  FiBriefcase,
  FiCheck,
  FiChevronDown,
  FiClipboard,
  FiCreditCard,
  FiHeart,
  FiShield,
  FiUser,
  FiUsers,
} from 'react-icons/fi';
import { useHospital } from '../../context/HospitalContext';
import loginHeroImg from '../../assets/login-hero.jpg';
import './LoginPage.css';

function roleIconFor(role) {
  switch (role) {
    case 'Administrator':
      return { icon: <FiShield />, tone: 'admin' };
    case 'Manager':
      return { icon: <FiBriefcase />, tone: 'admin' };
    case 'Doctor':
      return { icon: <FiActivity />, tone: 'doctor' };
    case 'Laboratory':
      return { icon: <FiClipboard />, tone: 'staff' };
    case 'Billing':
      return { icon: <FiCreditCard />, tone: 'staff' };
    case 'Pharmacy':
      return { icon: <FiBox />, tone: 'staff' };
    case 'HR':
      return { icon: <FiUsers />, tone: 'staff' };
    case 'Nursing':
      return { icon: <FiHeart />, tone: 'staff' };
    default:
      return { icon: <FiUser />, tone: 'staff' };
  }
}

function secondaryLabelFor(acc) {
  if (acc.role === 'Administrator') return 'Administrator';
  if (acc.role === 'Manager') return acc.designation || 'Hospital Manager';
  if (acc.role === 'Doctor') return acc.designation || acc.department || 'Specialist';
  return acc.designation || acc.role || 'Hospital Staff';
}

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

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const dropdownWrapRef = useRef(null);
  const optionRefs = useRef([]);

  const adminAccounts = useMemo(
    () => availableLoginAccounts.filter((a) => a.role === 'Administrator' || a.role === 'Manager'),
    [availableLoginAccounts]
  );
  const doctorAccounts = useMemo(
    () => availableLoginAccounts.filter((a) => a.role === 'Doctor'),
    [availableLoginAccounts]
  );
  const staffAccounts = useMemo(
    () => availableLoginAccounts.filter((a) => a.role !== 'Administrator' && a.role !== 'Manager' && a.role !== 'Doctor'),
    [availableLoginAccounts]
  );

  const groupedAccounts = useMemo(() => {
    const groups = [];
    if (adminAccounts.length > 0) groups.push({ label: 'Administrator', items: adminAccounts });
    if (doctorAccounts.length > 0) groups.push({ label: 'Doctors', items: doctorAccounts });
    if (staffAccounts.length > 0) groups.push({ label: 'Hospital Staff', items: staffAccounts });
    return groups;
  }, [adminAccounts, doctorAccounts, staffAccounts]);

  const flatAccounts = useMemo(
    () => groupedAccounts.flatMap((g) => g.items),
    [groupedAccounts]
  );

  const selectedAccount = useMemo(
    () =>
      flatAccounts.find((a) => a.id === selectedAccountId) ||
      flatAccounts[0] || {
        id: 'ACC-ADMIN',
        name: 'James Dawson',
        email,
        role: 'Administrator',
        designation: 'Administrator',
      },
    [flatAccounts, selectedAccountId, email]
  );

  useEffect(() => {
    if (!dropdownOpen) return undefined;
    const handleOutside = (e) => {
      if (dropdownWrapRef.current && !dropdownWrapRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [dropdownOpen]);

  const handleAccountSelect = (accountId) => {
    setSelectedAccountId(accountId);
    setErrorMsg('');
    const found = availableLoginAccounts.find((a) => a.id === accountId);
    if (found) {
      setEmail(found.email);
      setPassword('Medix@2026');
    }
    setDropdownOpen(false);
  };

  const openDropdown = () => {
    const currentIdx = flatAccounts.findIndex((a) => a.id === selectedAccount.id);
    setHighlightedIdx(currentIdx >= 0 ? currentIdx : 0);
    setDropdownOpen(true);
  };

  const handleDropdownKeyDown = (e) => {
    if (flatAccounts.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!dropdownOpen) {
        openDropdown();
        return;
      }
      const next = (highlightedIdx + 1) % flatAccounts.length;
      setHighlightedIdx(next);
      optionRefs.current[next]?.scrollIntoView?.({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!dropdownOpen) {
        openDropdown();
        return;
      }
      const prev = (highlightedIdx - 1 + flatAccounts.length) % flatAccounts.length;
      setHighlightedIdx(prev);
      optionRefs.current[prev]?.scrollIntoView?.({ block: 'nearest' });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!dropdownOpen) {
        openDropdown();
      } else if (flatAccounts[highlightedIdx]) {
        handleAccountSelect(flatAccounts[highlightedIdx].id);
      }
    } else if (e.key === 'Escape') {
      if (dropdownOpen) {
        e.preventDefault();
        setDropdownOpen(false);
      }
    } else if (e.key === 'Tab' && dropdownOpen) {
      setDropdownOpen(false);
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

  const logoChar = settings.hospital.logoText;
  const selectedVisual = roleIconFor(selectedAccount.role);
  let optionCursor = 0;

  return (
    <div className="login-screen">
      <div className="login-hero">
        <div
          className="login-hero-bg"
          style={{ backgroundImage: `url(${loginHeroImg})` }}
          aria-hidden="true"
        />
        <div className="login-hero-overlay" aria-hidden="true" />

        <div className="login-hero-content">
          <div className="login-brand">
            <div className="brand-badge small">
              {logoChar && logoChar !== '❤' ? <span>{logoChar}</span> : <FiHeart />}
            </div>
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
      </div>

      <div className="login-panel-col">
        {!resetMode ? (
          <form key="login-form" className="login-panel" onSubmit={handleSubmit}>
            <h2>Welcome back</h2>
            <p>Sign in with your individual doctor, staff, or administrator credentials</p>

            <label id="login-account-label" className="field-label" htmlFor="login-account-trigger">
              USER ACCOUNT
            </label>
            <div className="account-dropdown-wrap" ref={dropdownWrapRef}>
              <button
                id="login-account-trigger"
                type="button"
                role="combobox"
                aria-labelledby="login-account-label"
                aria-expanded={dropdownOpen}
                aria-haspopup="listbox"
                aria-controls="login-account-listbox"
                className={`account-dropdown-trigger ${dropdownOpen ? 'open' : ''}`}
                onClick={() => (dropdownOpen ? setDropdownOpen(false) : openDropdown())}
                onKeyDown={handleDropdownKeyDown}
              >
                <span className="account-trigger-left">
                  <span className={`account-role-icon ${selectedVisual.tone}`} aria-hidden="true">
                    {selectedVisual.icon}
                  </span>
                  <span className="account-trigger-text">
                    <span className="account-primary-name">{selectedAccount.name}</span>
                    <span className="account-secondary-meta">{secondaryLabelFor(selectedAccount)}</span>
                  </span>
                </span>
                <FiChevronDown className={`account-chevron ${dropdownOpen ? 'rotated' : ''}`} aria-hidden="true" />
              </button>

              {dropdownOpen ? (
                <div
                  id="login-account-listbox"
                  role="listbox"
                  aria-labelledby="login-account-label"
                  className="account-dropdown-menu"
                  onKeyDown={handleDropdownKeyDown}
                >
                  {groupedAccounts.length > 0 ? (
                    groupedAccounts.map((group) => (
                      <div key={group.label} className="account-group" role="group" aria-label={group.label}>
                        <div className="account-group-heading">{group.label}</div>
                        {group.items.map((acc) => {
                          const idx = optionCursor;
                          optionCursor += 1;
                          const visual = roleIconFor(acc.role);
                          const isSelected = acc.id === selectedAccount.id;
                          const isHighlighted = idx === highlightedIdx;
                          return (
                            <button
                              key={acc.id}
                              ref={(el) => {
                                optionRefs.current[idx] = el;
                              }}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              className={`account-option ${isSelected ? 'selected' : ''} ${isHighlighted ? 'highlighted' : ''}`}
                              onMouseEnter={() => setHighlightedIdx(idx)}
                              onClick={() => handleAccountSelect(acc.id)}
                            >
                              <span className="account-trigger-left">
                                <span className={`account-role-icon ${visual.tone}`} aria-hidden="true">
                                  {visual.icon}
                                </span>
                                <span className="account-trigger-text">
                                  <span className="account-primary-name">{acc.name}</span>
                                  <span className="account-secondary-meta">{secondaryLabelFor(acc)}</span>
                                </span>
                              </span>
                              {isSelected ? <FiCheck className="account-chevron" aria-hidden="true" /> : null}
                            </button>
                          );
                        })}
                      </div>
                    ))
                  ) : (
                    <div className="account-empty-state">Loading user accounts...</div>
                  )}
                </div>
              ) : null}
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
          <form key="reset-form" className="login-panel" onSubmit={handleResetSubmit}>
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

            <button type="submit" className="login-btn" disabled={submitting}>
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
            <div style={{ marginTop: '12px', textAlign: 'center' }}>
              <button type="button" className="link-button" onClick={() => { setResetMode(false); setErrorMsg(''); }}>
                Back to Sign In
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default LoginPage;
