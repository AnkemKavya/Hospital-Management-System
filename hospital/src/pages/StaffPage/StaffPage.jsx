import { useEffect, useMemo, useState } from 'react';
import { FiEye, FiEdit2, FiTrash2, FiSearch, FiKey, FiPower } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import Modal from '../../components/Modal/Modal';
import { useHospital, resolveStaffRole } from '../../context/HospitalContext';
import { admissionCategories, staffCategories } from '../../data/mockData';
import { formatDisplayDate, nextSequentialId, toInputDate } from '../../utils/formatters';
import './StaffPage.css';

const DEPARTMENT_OPTIONS = Object.keys(staffCategories);
const ALL_DESIGNATIONS = Array.from(new Set(Object.values(staffCategories).flat()));

function StaffPage() {
  const {
    visibleStaff,
    permissions,
    settings,
    focusedRecord,
    setFocusedRecord,
    addStaff,
    updateStaff,
    deleteStaff,
    toggleAccountStatus,
    resetAccountPassword,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [designationFilter, setDesignationFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | 'view' | 'delete'
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [formError, setFormError] = useState('');
  const [resetPasswordInput, setResetPasswordInput] = useState('');
  const [resetError, setResetError] = useState('');

  const [staffForm, setStaffForm] = useState({
    id: '',
    name: '',
    department: DEPARTMENT_OPTIONS[0],
    designation: staffCategories[DEPARTMENT_OPTIONS[0]][0],
    assignedWard: 'General Ward',
    phone: '',
    email: '',
    joiningDate: '2026-09-12',
    employmentStatus: 'Active',
    loginStatus: 'Active',
    photo: '',
    initialPassword: '',
  });

  useEffect(() => {
    if (!focusedRecord) return;
    if (focusedRecord.action === 'new' && permissions.canManageStaff) {
      setSelectedStaff(null);
      setFormError('');
      setStaffForm({
        id: nextSequentialId(visibleStaff, 'id', 'STF-', 1, 3),
        name: '',
        department: 'Reception',
        designation: staffCategories.Reception[0],
        assignedWard: 'General Ward',
        phone: '',
        email: '',
        joiningDate: '2026-09-12',
        employmentStatus: 'Active',
        loginStatus: 'Active',
        photo: '',
        initialPassword: '',
      });
      setModalMode('add');
      setFocusedRecord(null);
    } else if (focusedRecord.query) {
      setSearch(focusedRecord.query);
      setDepartmentFilter('All');
      setDesignationFilter('All');
      setStatusFilter('All');
      setFocusedRecord(null);
    }
  }, [focusedRecord, setFocusedRecord, permissions.canManageStaff, visibleStaff]);

  const activeStaff = useMemo(
    () => (selectedStaff ? visibleStaff.find((s) => s.id === selectedStaff.id) || selectedStaff : null),
    [visibleStaff, selectedStaff]
  );

  const designationFilterOptions = useMemo(() => {
    if (departmentFilter !== 'All' && staffCategories[departmentFilter]) {
      return staffCategories[departmentFilter];
    }
    const extra = visibleStaff.map((s) => s.designation).filter(Boolean);
    return Array.from(new Set([...ALL_DESIGNATIONS, ...extra]));
  }, [departmentFilter, visibleStaff]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleStaff.filter((stf) => {
      if (departmentFilter !== 'All' && stf.department !== departmentFilter) return false;
      if (designationFilter !== 'All' && stf.designation !== designationFilter) return false;
      if (statusFilter !== 'All' && stf.employmentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        stf.id.toLowerCase().includes(q) ||
        stf.name.toLowerCase().includes(q) ||
        stf.department.toLowerCase().includes(q) ||
        stf.designation.toLowerCase().includes(q) ||
        String(stf.email || '').toLowerCase().includes(q) ||
        String(stf.phone || '').toLowerCase().includes(q)
      );
    });
  }, [visibleStaff, search, departmentFilter, designationFilter, statusFilter]);

  const openAddStaff = () => {
    setFormError('');
    setSelectedStaff(null);
    setStaffForm({
      id: nextSequentialId(visibleStaff, 'id', 'STF-', 1, 3),
      name: '',
      department: 'Reception',
      designation: staffCategories.Reception[0],
      assignedWard: 'General Ward',
      phone: '',
      email: '',
      joiningDate: '2026-09-12',
      employmentStatus: 'Active',
      loginStatus: 'Active',
      photo: '',
      initialPassword: '',
    });
    setModalMode('add');
  };

  const openEditStaff = (stf) => {
    setFormError('');
    setSelectedStaff(stf);
    const dept = DEPARTMENT_OPTIONS.includes(stf.department) ? stf.department : DEPARTMENT_OPTIONS[0];
    setStaffForm({
      id: stf.id,
      name: stf.name,
      department: dept,
      designation: stf.designation || staffCategories[dept][0],
      assignedWard: stf.assignedWard || 'General Ward',
      phone: stf.phone || '',
      email: stf.email || '',
      joiningDate: toInputDate(stf.joiningDate) || '2026-09-12',
      employmentStatus: stf.employmentStatus || 'Active',
      loginStatus: stf.loginStatus || 'Active',
      photo: stf.photo || '',
      initialPassword: '',
    });
    setModalMode('edit');
  };

  const openViewStaff = (stf) => {
    setSelectedStaff(stf);
    setResetPasswordInput('');
    setResetError('');
    setModalMode('view');
  };

  const handleDepartmentChange = (nextDept) => {
    const validList = staffCategories[nextDept] || [];
    setStaffForm((prev) => ({
      ...prev,
      department: nextDept,
      designation: validList.includes(prev.designation) ? prev.designation : validList[0] || '',
    }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setStaffForm((prev) => ({ ...prev, photo: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    const cleanName = staffForm.name.trim();
    const cleanEmail = staffForm.email.trim();
    const cleanPhone = staffForm.phone.trim();
    const cleanDesignation = staffForm.designation.trim();

    if (!cleanName) {
      setFormError('Staff Name is required.');
      return;
    }
    if (/\bdoctor\b|\bphysician\b|\bsurgeon\b/i.test(cleanDesignation) || /^dr\./i.test(cleanName)) {
      setFormError('Doctors belong on the Doctors page. Staff management is for non-doctor employees only.');
      return;
    }
    if (!cleanPhone) {
      setFormError('Contact Number is required.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid work email address.');
      return;
    }
    if (staffForm.initialPassword && staffForm.initialPassword.length < 8) {
      setFormError('Initial Login Password must be at least 8 characters.');
      return;
    }

    const payload = {
      id: staffForm.id.trim(),
      name: cleanName,
      department: staffForm.department,
      designation: cleanDesignation,
      assignedWard: staffForm.department === 'Nursing' ? staffForm.assignedWard : '',
      phone: cleanPhone,
      email: cleanEmail,
      joiningDate: formatDisplayDate(staffForm.joiningDate, settings.preferences.dateFormat),
      employmentStatus: staffForm.employmentStatus,
      loginStatus: staffForm.loginStatus,
      photo: staffForm.photo,
      ...(modalMode === 'add' && staffForm.initialPassword ? { initialPassword: staffForm.initialPassword } : {}),
    };

    const res = modalMode === 'edit' && activeStaff
      ? await updateStaff(activeStaff.id, payload)
      : await addStaff(payload);
    if (res && res.ok === false) {
      setFormError(res.error);
      return;
    }
    setModalMode(null);
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    if (!activeStaff) return;
    if (!resetPasswordInput || resetPasswordInput.length < 8) {
      setResetError('New password must be at least 8 characters.');
      return;
    }
    const result = await resetAccountPassword(activeStaff.email, resetPasswordInput);
    if (!result.ok) {
      setResetError(result.error);
      return;
    }
    setResetError('');
    setResetPasswordInput('');
  };

  const formDesignations = staffCategories[staffForm.department] || ALL_DESIGNATIONS;

  return (
    <>
      <TopBar
        title="Staff"
        subtitle="Non-doctor hospital employees, departments, roles, and login access"
      />

      <div className="toolbar">
        <div className="search-input">
          <FiSearch />
          <input
            type="text"
            aria-label="Search staff"
            placeholder="Search by Staff ID, name, department, designation, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="staff-filter-select"
          aria-label="Filter staff by department"
          value={departmentFilter}
          onChange={(e) => {
            setDepartmentFilter(e.target.value);
            setDesignationFilter('All');
          }}
        >
          <option value="All">All Departments</option>
          {DEPARTMENT_OPTIONS.map((dept) => (
            <option key={dept} value={dept}>{dept}</option>
          ))}
        </select>

        <select
          className="staff-filter-select"
          aria-label="Filter staff by designation"
          value={designationFilter}
          onChange={(e) => setDesignationFilter(e.target.value)}
        >
          <option value="All">All Designations</option>
          {designationFilterOptions.map((des) => (
            <option key={des} value={des}>{des}</option>
          ))}
        </select>

        <select
          className="staff-filter-select"
          aria-label="Filter staff by employment status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="On Leave">On Leave</option>
          <option value="Inactive">Inactive</option>
        </select>

        {permissions.canManageStaff ? (
          <button type="button" className="primary-btn" onClick={openAddStaff}>
            + Add Staff
          </button>
        ) : null}
      </div>

      <div className="table-card staff-table-card">
        <table>
          <thead>
            <tr>
              <th>Staff ID</th>
              <th>Staff Name</th>
              <th>Profile Photo</th>
              <th>Department</th>
              <th>Designation</th>
              <th>Contact Number</th>
              <th>Email</th>
              <th>Joining Date</th>
              <th>Employment Status</th>
              <th>Login Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredStaff.length > 0 ? (
              filteredStaff.map((stf) => (
                <tr key={stf.id}>
                  <td>{stf.id}</td>
                  <td>
                    <div className="patient-name inline-name">{stf.name}</div>
                    {stf.assignedWard ? <small>{stf.assignedWard}</small> : null}
                  </td>
                  <td>
                    <div className="staff-photo-cell">
                      {stf.photo ? (
                        <img src={stf.photo} alt={stf.name} className="staff-avatar-photo" />
                      ) : (
                        <span className="mini-avatar" aria-label={`${stf.name} avatar`}>
                          {stf.initials}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>{stf.department}</td>
                  <td>{stf.designation}</td>
                  <td>{stf.phone}</td>
                  <td>{stf.email}</td>
                  <td>{stf.joiningDate}</td>
                  <td>
                    <span
                      className={`pill ${
                        stf.employmentStatus === 'Active'
                          ? 'active'
                          : stf.employmentStatus === 'On Leave'
                            ? 'warning'
                            : 'critical'
                      }`}
                    >
                      {stf.employmentStatus}
                    </span>
                  </td>
                  <td>
                    <span className={`pill ${stf.loginStatus === 'Active' ? 'active' : 'critical'}`}>
                      {stf.loginStatus || 'Active'}
                    </span>
                  </td>
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="icon-btn"
                      title="View staff profile & login access"
                      aria-label={`View ${stf.name}`}
                      onClick={() => openViewStaff(stf)}
                    >
                      <FiEye />
                    </button>
                    {permissions.canManageStaff ? (
                      <>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit staff"
                          aria-label={`Edit ${stf.name}`}
                          onClick={() => openEditStaff(stf)}
                        >
                          <FiEdit2 />
                        </button>
                        {permissions.canDeleteStaff ? (
                          <button
                            type="button"
                            className="icon-btn"
                            title="Delete staff"
                            aria-label={`Delete ${stf.name}`}
                            onClick={() => {
                              setSelectedStaff(stf);
                              setModalMode('delete');
                            }}
                          >
                            <FiTrash2 />
                          </button>
                        ) : null}
                      </>
                    ) : null}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="11" className="empty-table-cell">
                  No staff members match your search or filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* View Staff Profile & Account Controls */}
      <Modal
        isOpen={modalMode === 'view' && Boolean(activeStaff)}
        onClose={() => setModalMode(null)}
        title={activeStaff?.name || 'Staff Profile'}
        subtitle={`${activeStaff?.id} · ${activeStaff?.designation} · ${activeStaff?.department}`}
        size="lg"
      >
        {activeStaff ? (
          <>
            <div className="staff-profile-header">
              {activeStaff.photo ? (
                <img src={activeStaff.photo} alt={activeStaff.name} className="staff-avatar-lg" />
              ) : (
                <span className="staff-initials-lg">{activeStaff.initials}</span>
              )}
              <div>
                <div style={{ fontWeight: 700, color: '#193D3B', fontSize: '0.96rem' }}>{activeStaff.name}</div>
                <div style={{ fontSize: '0.78rem', color: '#718381' }}>
                  {activeStaff.designation} · {activeStaff.department}
                  {activeStaff.assignedWard ? ` (${activeStaff.assignedWard})` : ''}
                </div>
              </div>
            </div>

            <div className="hms-detail-grid">
              <div className="hms-detail-item"><span>Staff ID</span><strong>{activeStaff.id}</strong></div>
              <div className="hms-detail-item">
                <span>Access Role</span>
                <strong>{activeStaff.roleKey || resolveStaffRole(activeStaff.designation, activeStaff.department)}</strong>
              </div>
              <div className="hms-detail-item"><span>Contact Number</span><strong>{activeStaff.phone}</strong></div>
              <div className="hms-detail-item"><span>Email</span><strong>{activeStaff.email}</strong></div>
              <div className="hms-detail-item"><span>Joining Date</span><strong>{activeStaff.joiningDate}</strong></div>
              <div className="hms-detail-item"><span>Employment Status</span><strong>{activeStaff.employmentStatus}</strong></div>
              <div className="hms-detail-item"><span>Login Status</span><strong>{activeStaff.loginStatus || 'Active'}</strong></div>
              {activeStaff.assignedWard ? (
                <div className="hms-detail-item"><span>Assigned Ward</span><strong>{activeStaff.assignedWard}</strong></div>
              ) : null}
            </div>

            {permissions.canManageStaff ? (
              <div className="staff-account-box">
                <div className="staff-account-row">
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#193D3B' }}>
                    Individual Login Account: <strong>{activeStaff.loginStatus || 'Active'}</strong>
                  </span>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() =>
                      toggleAccountStatus(
                        activeStaff.id,
                        (activeStaff.loginStatus || 'Active') === 'Active' ? 'Inactive' : 'Active'
                      )
                    }
                  >
                    <FiPower />{' '}
                    {(activeStaff.loginStatus || 'Active') === 'Active' ? 'Deactivate Login' : 'Activate Login'}
                  </button>
                </div>

                <form className="staff-reset-row" onSubmit={handlePasswordReset}>
                  <input
                    type="password"
                    aria-label="Reset staff password"
                    placeholder="Set new password (min 8 chars)"
                    value={resetPasswordInput}
                    onChange={(e) => setResetPasswordInput(e.target.value)}
                  />
                  <button type="submit" className="secondary-btn">
                    <FiKey /> Reset Password
                  </button>
                </form>
                {resetError ? <div className="hms-form-error" style={{ margin: 0 }}>{resetError}</div> : null}
              </div>
            ) : null}

            <div className="hms-form-actions">
              {permissions.canManageStaff ? (
                <button type="button" className="secondary-btn" onClick={() => openEditStaff(activeStaff)}>
                  Edit Staff
                </button>
              ) : null}
              <button type="button" className="primary-sm" onClick={() => setModalMode(null)}>
                Close
              </button>
            </div>
          </>
        ) : null}
      </Modal>

      {/* Add / Edit Staff Modal */}
      <Modal
        isOpen={(modalMode === 'add' || modalMode === 'edit') && permissions.canManageStaff}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? `Edit Staff — ${activeStaff?.name}` : 'Add Staff Member'}
        subtitle="Non-doctor employees only (Administration, Reception, Nursing, Operations, HR, Finance, Lab, Pharmacy)"
        size="lg"
      >
        <form onSubmit={handleSaveStaff}>
          <div className="hms-form-grid">
            <div className="hms-form-field">
              <label htmlFor="stf-id">Staff ID</label>
              <input
                id="stf-id"
                type="text"
                value={staffForm.id}
                readOnly={modalMode === 'edit'}
                onChange={(e) => setStaffForm((p) => ({ ...p, id: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="stf-name">Staff Name *</label>
              <input
                id="stf-name"
                type="text"
                value={staffForm.name}
                onChange={(e) => setStaffForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="stf-dept">Department *</label>
              <select
                id="stf-dept"
                value={staffForm.department}
                onChange={(e) => handleDepartmentChange(e.target.value)}
              >
                {DEPARTMENT_OPTIONS.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="stf-desig">Designation *</label>
              <select
                id="stf-desig"
                value={staffForm.designation}
                onChange={(e) => setStaffForm((p) => ({ ...p, designation: e.target.value }))}
              >
                {formDesignations.map((des) => (
                  <option key={des} value={des}>{des}</option>
                ))}
              </select>
            </div>

            {staffForm.department === 'Nursing' ? (
              <div className="hms-form-field">
                <label htmlFor="stf-ward">Assigned Ward</label>
                <select
                  id="stf-ward"
                  value={staffForm.assignedWard}
                  onChange={(e) => setStaffForm((p) => ({ ...p, assignedWard: e.target.value }))}
                >
                  {admissionCategories.map((ward) => (
                    <option key={ward} value={ward}>{ward}</option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="hms-form-field">
              <label htmlFor="stf-phone">Contact Number *</label>
              <input
                id="stf-phone"
                type="tel"
                value={staffForm.phone}
                onChange={(e) => setStaffForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="stf-email">Email *</label>
              <input
                id="stf-email"
                type="email"
                value={staffForm.email}
                onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="stf-join">Joining Date</label>
              <input
                id="stf-join"
                type="date"
                value={staffForm.joiningDate}
                onChange={(e) => setStaffForm((p) => ({ ...p, joiningDate: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="stf-emp-status">Employment Status</label>
              <select
                id="stf-emp-status"
                value={staffForm.employmentStatus}
                onChange={(e) => setStaffForm((p) => ({ ...p, employmentStatus: e.target.value }))}
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="stf-login-status">Login Status</label>
              <select
                id="stf-login-status"
                value={staffForm.loginStatus}
                onChange={(e) => setStaffForm((p) => ({ ...p, loginStatus: e.target.value }))}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="hms-form-field full-width">
              <label htmlFor="stf-photo">Profile Photo (Optional)</label>
              <div className="staff-photo-upload-row">
                <input
                  id="stf-photo"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                />
                {staffForm.photo ? (
                  <>
                    <img src={staffForm.photo} alt="Preview" className="staff-avatar-photo" />
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => setStaffForm((p) => ({ ...p, photo: '' }))}
                    >
                      Remove Photo
                    </button>
                  </>
                ) : null}
              </div>
            </div>

            {modalMode === 'add' ? (
              <div className="hms-form-field full-width">
                <label htmlFor="stf-init-pass">Initial Login Password (optional, defaults to org policy)</label>
                <input
                  id="stf-init-pass"
                  type="password"
                  value={staffForm.initialPassword}
                  onChange={(e) => setStaffForm((p) => ({ ...p, initialPassword: e.target.value }))}
                />
              </div>
            ) : null}
          </div>

          {formError ? <div className="hms-form-error">{formError}</div> : null}

          <div className="hms-form-actions">
            <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              Save Staff
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Staff Confirmation */}
      <Modal
        isOpen={modalMode === 'delete' && Boolean(activeStaff)}
        onClose={() => setModalMode(null)}
        title="Delete Staff Member"
        subtitle="Remove employee and disable linked login account"
        size="sm"
      >
        <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: '#193D3B' }}>
          Delete <strong>{activeStaff?.name}</strong> ({activeStaff?.id}) from Staff directory?
        </p>
        <div className="hms-form-actions">
          <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="danger-sm"
            onClick={() => {
              deleteStaff(activeStaff.id);
              setModalMode(null);
            }}
          >
            Delete Staff
          </button>
        </div>
      </Modal>
    </>
  );
}

export default StaffPage;
