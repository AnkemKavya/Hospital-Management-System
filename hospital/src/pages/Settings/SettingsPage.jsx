import { useState } from 'react';
import { FiCheck, FiShield, FiSliders, FiUser, FiHome } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import { useHospital } from '../../context/HospitalContext';
import { formatINR } from '../../utils/currency';
import './Settings.css';

function SettingsPage() {
  const { settings, permissions, role, currentUser, updateSettings, resetAccountPassword } = useHospital();

  const [hospitalForm, setHospitalForm] = useState(settings.hospital);
  const [profileForm, setProfileForm] = useState(settings.profile);
  const [prefsForm, setPrefsForm] = useState(settings.preferences);
  const [securityForm, setSecurityForm] = useState({
    sessionTimeout: settings.security.sessionTimeout,
    twoFactorEnabled: settings.security.twoFactorEnabled,
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errorMsg, setErrorMsg] = useState('');

  const handleSaveHospital = (e) => {
    e.preventDefault();
    if (!hospitalForm.name.trim() || !hospitalForm.email.trim()) {
      setErrorMsg('Hospital Name and Email are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(hospitalForm.email.trim())) {
      setErrorMsg('Please enter a valid hospital email.');
      return;
    }
    setErrorMsg('');
    updateSettings('hospital', {
      ...hospitalForm,
      name: hospitalForm.name.trim(),
      email: hospitalForm.email.trim(),
    });
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!profileForm.name.trim() || !profileForm.email.trim()) {
      setErrorMsg('User Name and Email are required.');
      return;
    }
    setErrorMsg('');
    updateSettings('profile', {
      ...profileForm,
      name: profileForm.name.trim(),
      email: profileForm.email.trim(),
    });
  };

  const handleSavePrefs = (e) => {
    e.preventDefault();
    setErrorMsg('');
    updateSettings('preferences', prefsForm);
  };

  const handleSaveSecurity = async (e) => {
    e.preventDefault();
    if (securityForm.newPassword || securityForm.confirmPassword) {
      if (!securityForm.currentPassword) {
        setErrorMsg('Enter your current password to set a new password.');
        return;
      }
      if (securityForm.newPassword.length < 8) {
        setErrorMsg('New password must be at least 8 characters.');
        return;
      }
      if (securityForm.newPassword !== securityForm.confirmPassword) {
        setErrorMsg('New password and confirmation do not match.');
        return;
      }
      const pwRes = await resetAccountPassword(currentUser.email, securityForm.newPassword, securityForm.currentPassword);
      if (!pwRes.ok) {
        setErrorMsg(pwRes.error || 'Could not update password.');
        return;
      }
    }
    setErrorMsg('');
    await updateSettings('security', {
      sessionTimeout: securityForm.sessionTimeout,
      twoFactorEnabled: securityForm.twoFactorEnabled,
      passwordUpdatedAt: securityForm.newPassword ? 'Updated today' : settings.security.passwordUpdatedAt,
    });
    setSecurityForm((prev) => ({
      ...prev,
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    }));
  };

  return (
    <div className="settings-page">
      <TopBar title="Settings" subtitle={`Configure hospital, profile, preferences, and security (${role})`} />

      {errorMsg ? <div className="hms-form-error" style={{ marginTop: 0 }}>{errorMsg}</div> : null}

      <div className="settings-sections-grid">
        {/* General Settings */}
        <form className="panel settings-panel-card" onSubmit={handleSaveHospital}>
          <div className="settings-card-head">
            <span className="settings-icon-badge"><FiHome /></span>
            <div>
              <h3>General Settings</h3>
              <p>Hospital branding and contact directory</p>
            </div>
          </div>

          <div className="hms-form-grid">
            <div className="hms-form-field">
              <label htmlFor="set-hosp-name">Hospital Name *</label>
              <input
                id="set-hosp-name"
                type="text"
                disabled={!permissions.canEditHospitalSettings}
                value={hospitalForm.name}
                onChange={(e) => setHospitalForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="set-hosp-logo">Hospital Logo Mark</label>
              <input
                id="set-hosp-logo"
                type="text"
                maxLength={4}
                disabled={!permissions.canEditHospitalSettings}
                value={hospitalForm.logoText}
                onChange={(e) => setHospitalForm((p) => ({ ...p, logoText: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="set-hosp-phone">Contact Number</label>
              <input
                id="set-hosp-phone"
                type="tel"
                disabled={!permissions.canEditHospitalSettings}
                value={hospitalForm.phone}
                onChange={(e) => setHospitalForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="set-hosp-email">Email *</label>
              <input
                id="set-hosp-email"
                type="email"
                disabled={!permissions.canEditHospitalSettings}
                value={hospitalForm.email}
                onChange={(e) => setHospitalForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="hms-form-field full-width">
              <label htmlFor="set-hosp-addr">Hospital Address</label>
              <input
                id="set-hosp-addr"
                type="text"
                disabled={!permissions.canEditHospitalSettings}
                value={hospitalForm.address}
                onChange={(e) => setHospitalForm((p) => ({ ...p, address: e.target.value }))}
              />
            </div>
          </div>

          <div className="hms-form-actions">
            {permissions.canEditHospitalSettings ? (
              <button type="submit" className="primary-sm">
                <FiCheck /> Save Changes
              </button>
            ) : (
              <span className="settings-readonly-note">Managed by Administrator / Manager</span>
            )}
          </div>
        </form>

        {/* Profile Settings */}
        <form className="panel settings-panel-card" onSubmit={handleSaveProfile}>
          <div className="settings-card-head">
            <span className="settings-icon-badge"><FiUser /></span>
            <div>
              <h3>Profile Settings</h3>
              <p>Account display details and contact info</p>
            </div>
          </div>

          <div className="hms-form-grid">
            <div className="hms-form-field">
              <label htmlFor="set-prof-name">User Name *</label>
              <input
                id="set-prof-name"
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="set-prof-email">Email *</label>
              <input
                id="set-prof-email"
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="set-prof-phone">Phone Number</label>
              <input
                id="set-prof-phone"
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="set-prof-dept">Department</label>
              <input
                id="set-prof-dept"
                type="text"
                value={profileForm.department}
                onChange={(e) => setProfileForm((p) => ({ ...p, department: e.target.value }))}
              />
            </div>
          </div>

          <div className="hms-form-actions">
            <button type="submit" className="primary-sm">
              <FiCheck /> Save Changes
            </button>
          </div>
        </form>

        {/* Application Preferences */}
        <form className="panel settings-panel-card" onSubmit={handleSavePrefs}>
          <div className="settings-card-head">
            <span className="settings-icon-badge"><FiSliders /></span>
            <div>
              <h3>Application Preferences</h3>
              <p>Currency ({formatINR(125000)}), date format, and notifications</p>
            </div>
          </div>

          <div className="hms-form-grid">
            <div className="hms-form-field">
              <label htmlFor="set-currency">Currency</label>
              <select
                id="set-currency"
                value={prefsForm.currency}
                onChange={(e) => setPrefsForm((p) => ({ ...p, currency: e.target.value }))}
              >
                <option value="INR">INR (₹ — Indian Rupee)</option>
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="set-datefmt">Date Format</label>
              <select
                id="set-datefmt"
                value={prefsForm.dateFormat}
                onChange={(e) => setPrefsForm((p) => ({ ...p, dateFormat: e.target.value }))}
              >
                <option value="MMM D, YYYY">MMM D, YYYY (Sep 11, 2026)</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY (11/09/2026)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD (2026-09-11)</option>
              </select>
            </div>
          </div>

          <div className="settings-checkbox-list">
            <label>
              <input
                type="checkbox"
                checked={prefsForm.notifyLowStock}
                onChange={(e) => setPrefsForm((p) => ({ ...p, notifyLowStock: e.target.checked }))}
              />
              <span>Low pharmacy stock &amp; expiry notifications</span>
            </label>
            <label>
              <input
                type="checkbox"
                checked={prefsForm.notifyPendingLabs}
                onChange={(e) => setPrefsForm((p) => ({ ...p, notifyPendingLabs: e.target.checked }))}
              />
              <span>Pending laboratory test alerts</span>
            </label>
            <label>
              <input
                type="checkbox"
                checked={prefsForm.notifyPendingPayments}
                onChange={(e) => setPrefsForm((p) => ({ ...p, notifyPendingPayments: e.target.checked }))}
              />
              <span>Pending billing &amp; invoice alerts</span>
            </label>
            <label>
              <input
                type="checkbox"
                checked={prefsForm.notifyAppointments}
                onChange={(e) => setPrefsForm((p) => ({ ...p, notifyAppointments: e.target.checked }))}
              />
              <span>Appointment &amp; schedule alerts</span>
            </label>
          </div>

          <div className="hms-form-actions">
            <button type="submit" className="primary-sm">
              <FiCheck /> Save Changes
            </button>
          </div>
        </form>

        {/* Security Settings */}
        <form className="panel settings-panel-card" onSubmit={handleSaveSecurity}>
          <div className="settings-card-head">
            <span className="settings-icon-badge"><FiShield /></span>
            <div>
              <h3>Security Settings</h3>
              <p>Password management and session policies ({settings.security.passwordUpdatedAt})</p>
            </div>
          </div>

          {permissions.canEditSecurity ? (
            <>
              <div className="hms-form-grid">
                <div className="hms-form-field">
                  <label htmlFor="set-sec-curr">Current Password</label>
                  <input
                    id="set-sec-curr"
                    type="password"
                    autoComplete="current-password"
                    value={securityForm.currentPassword}
                    onChange={(e) => setSecurityForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  />
                </div>
                <div className="hms-form-field">
                  <label htmlFor="set-sec-timeout">Session Timeout</label>
                  <select
                    id="set-sec-timeout"
                    value={securityForm.sessionTimeout}
                    onChange={(e) => setSecurityForm((p) => ({ ...p, sessionTimeout: e.target.value }))}
                  >
                    <option value="30">30 minutes</option>
                    <option value="60">60 minutes</option>
                    <option value="240">4 hours</option>
                  </select>
                </div>
                <div className="hms-form-field">
                  <label htmlFor="set-sec-new">New Password</label>
                  <input
                    id="set-sec-new"
                    type="password"
                    autoComplete="new-password"
                    value={securityForm.newPassword}
                    onChange={(e) => setSecurityForm((p) => ({ ...p, newPassword: e.target.value }))}
                  />
                </div>
                <div className="hms-form-field">
                  <label htmlFor="set-sec-confirm">Confirm Password</label>
                  <input
                    id="set-sec-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={securityForm.confirmPassword}
                    onChange={(e) => setSecurityForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  />
                </div>
              </div>

              <div className="settings-checkbox-list">
                <label>
                  <input
                    type="checkbox"
                    checked={securityForm.twoFactorEnabled}
                    onChange={(e) => setSecurityForm((p) => ({ ...p, twoFactorEnabled: e.target.checked }))}
                  />
                  <span>Require Two-Factor Authentication for administrative actions</span>
                </label>
              </div>

              <div className="hms-form-actions">
                <button type="submit" className="primary-sm">
                  <FiCheck /> Save Changes
                </button>
              </div>
            </>
          ) : (
            <div className="settings-readonly-box">
              Security policy updates and password resets are restricted to the Administrator role.
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default SettingsPage;
