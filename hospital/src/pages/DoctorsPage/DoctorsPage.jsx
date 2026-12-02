import { useEffect, useMemo, useState } from 'react';
import { FiEye, FiEdit2, FiTrash2, FiSearch } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import Modal from '../../components/Modal/Modal';
import { useHospital } from '../../context/HospitalContext';
import { hospitalDepartments } from '../../data/mockData';
import { formatDisplayDate, nextSequentialId } from '../../utils/formatters';
import './DoctorsPage.css';

function DoctorsPage() {
  const {
    doctors,
    appointments,
    permissions,
    settings,
    focusedRecord,
    setFocusedRecord,
    getDoctorScheduleInfo,
    addDoctor,
    updateDoctor,
    deleteDoctor,
    toggleAccountStatus,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [slotDate, setSlotDate] = useState('2026-09-12');
  const [modalMode, setModalMode] = useState(null); // 'view' | 'edit' | 'add' | 'delete'
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [formError, setFormError] = useState('');

  const [doctorForm, setDoctorForm] = useState({
    id: '',
    name: '',
    specialty: '',
    department: 'Cardiology',
    status: 'Available',
    days: 'Mon-Fri',
    workingHours: '09:00 AM - 05:00 PM',
    leaveStatus: 'Active',
    leaveNote: '',
    email: '',
    phone: '',
    room: '',
    initialPassword: '',
  });

  useEffect(() => {
    if (!focusedRecord) return;
    if (focusedRecord.query) {
      setSearch(focusedRecord.query);
      setStatusFilter('All');
      setFocusedRecord(null);
    }
  }, [focusedRecord, setFocusedRecord]);

  const activeDoctor = useMemo(
    () => (selectedDoctor ? doctors.find((d) => d.id === selectedDoctor.id) || selectedDoctor : null),
    [doctors, selectedDoctor]
  );

  const displaySlotDate = useMemo(
    () => formatDisplayDate(slotDate, settings.preferences.dateFormat),
    [slotDate, settings.preferences.dateFormat]
  );

  const enrichedDoctors = useMemo(() => {
    return doctors.map((doc) => {
      const info = getDoctorScheduleInfo(doc.name, displaySlotDate);
      const effectiveStatus = info.isOnLeave
        ? 'On Leave'
        : doc.status === 'Unavailable' || doc.status === 'In Surgery'
          ? 'Unavailable'
          : info.availableSlots.length === 0
            ? 'Booked'
            : doc.status || 'Available';
      const bookedCount = info.bookedSlots.length;
      const openCount = info.availableSlots.length;
      return {
        ...doc,
        effectiveStatus,
        bookedCount,
        openCount,
        info,
      };
    });
  }, [doctors, getDoctorScheduleInfo, displaySlotDate]);

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedDoctors.filter((doc) => {
      const matchesStatus = statusFilter === 'All' || doc.effectiveStatus === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.id.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        String(doc.department || '').toLowerCase().includes(q) ||
        String(doc.email || '').toLowerCase().includes(q)
      );
    });
  }, [enrichedDoctors, search, statusFilter]);

  const openAddDoctor = () => {
    setFormError('');
    setSelectedDoctor(null);
    setDoctorForm({
      id: nextSequentialId(doctors, 'id', 'DOC-', 1, 3),
      name: '',
      specialty: 'Cardiology',
      department: 'Cardiology',
      status: 'Available',
      days: 'Mon-Fri',
      workingHours: '09:00 AM - 05:00 PM',
      leaveStatus: 'Active',
      leaveNote: '',
      email: '',
      phone: '',
      room: 'OPD-207',
      initialPassword: '',
    });
    setModalMode('add');
  };

  const openEditDoctor = (doc) => {
    setFormError('');
    setSelectedDoctor(doc);
    setDoctorForm({
      id: doc.id,
      name: doc.name,
      specialty: doc.specialty,
      department: doc.department || doc.specialty,
      status: doc.status,
      days: doc.days,
      workingHours: doc.workingHours || '09:00 AM - 05:00 PM',
      leaveStatus: doc.leaveStatus || (doc.status === 'On Leave' ? 'On Leave' : 'Active'),
      leaveNote: doc.leaveNote || '',
      email: doc.email || '',
      phone: doc.phone || '',
      room: doc.room || '',
      initialPassword: '',
    });
    setModalMode('edit');
  };

  const handleSaveDoctor = async (e) => {
    e.preventDefault();
    if (!doctorForm.name.trim()) {
      setFormError('Doctor Name is required.');
      return;
    }
    if (!doctorForm.specialty.trim()) {
      setFormError('Specialization is required.');
      return;
    }

    const payload = {
      ...doctorForm,
      name: doctorForm.name.trim().startsWith('Dr.') ? doctorForm.name.trim() : `Dr. ${doctorForm.name.trim()}`,
      specialty: doctorForm.specialty.trim(),
      leaveStatus: doctorForm.status === 'On Leave' ? 'On Leave' : doctorForm.leaveStatus,
      email: doctorForm.email.trim(),
      phone: doctorForm.phone.trim(),
      room: doctorForm.room.trim(),
    };

    const res = modalMode === 'edit' && activeDoctor
      ? await updateDoctor(activeDoctor.id, payload)
      : await addDoctor(payload);
    if (res && res.ok === false) {
      setFormError(res.error);
      return;
    }
    setModalMode(null);
  };

  const activeDocScheduleInfo = useMemo(
    () => (activeDoctor ? getDoctorScheduleInfo(activeDoctor.name, displaySlotDate) : null),
    [activeDoctor, getDoctorScheduleInfo, displaySlotDate]
  );

  const activeDocAppointments = useMemo(() => {
    if (!activeDoctor) return [];
    return appointments.filter((a) => a.doctor === activeDoctor.name && a.status !== 'Cancelled');
  }, [appointments, activeDoctor]);

  return (
    <>
      <TopBar title="Doctors" subtitle="Medical staff availability, timings, and leave directory" />

      <div className="toolbar">
        <div className="search-input">
          <FiSearch />
          <input
            type="text"
            aria-label="Search doctors"
            placeholder="Search by Doctor ID, name, specialization, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="tabs" role="tablist" aria-label="Filter doctors by availability">
          {['All', 'Available', 'Booked', 'On Leave', 'Unavailable'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`tab ${statusFilter === tab ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
        <label className="doc-date-picker-label">
          <span>Slots Date:</span>
          <input
            type="date"
            aria-label="Check doctor slots date"
            value={slotDate}
            onChange={(e) => setSlotDate(e.target.value)}
          />
        </label>
        {permissions.canManageDoctors ? (
          <button type="button" className="primary-btn" onClick={openAddDoctor}>
            + Add Doctor
          </button>
        ) : null}
      </div>

      <div className="table-card doctors-table-card">
        <table>
          <thead>
            <tr>
              <th>Doctor ID</th>
              <th>Doctor Name</th>
              <th>Specialization</th>
              <th>Department</th>
              <th>Contact Number</th>
              <th>Email</th>
              <th>Availability Status</th>
              <th>Working Days</th>
              <th>Working Hours</th>
              <th>Appointment Timings</th>
              <th>Leave Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredDoctors.length > 0 ? (
              filteredDoctors.map((doc) => (
                <tr key={doc.id}>
                  <td>{doc.id}</td>
                  <td>
                    <div className="patient-cell">
                      <span className="mini-avatar">{doc.initials}</span>
                      <div>
                        <div className="patient-name inline-name">{doc.name}</div>
                        <small>{doc.experience} · {doc.room}</small>
                      </div>
                    </div>
                  </td>
                  <td>{doc.specialty}</td>
                  <td>{doc.department}</td>
                  <td>{doc.phone}</td>
                  <td>{doc.email}</td>
                  <td>
                    <span
                      className={`pill ${
                        doc.effectiveStatus === 'Available'
                          ? 'active'
                          : doc.effectiveStatus === 'On Leave'
                            ? 'warning'
                            : 'critical'
                      }`}
                    >
                      {doc.effectiveStatus}
                    </span>
                  </td>
                  <td>{doc.days}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{doc.workingHours}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {doc.effectiveStatus === 'On Leave'
                      ? 'On Leave'
                      : `${doc.bookedCount} booked · ${doc.openCount} open`}
                  </td>
                  <td>
                    <span className={`pill ${doc.leaveStatus === 'On Leave' ? 'warning' : 'soft'}`}>
                      {doc.leaveStatus}
                    </span>
                  </td>
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="icon-btn"
                      title="View profile & appointment slots"
                      aria-label={`View ${doc.name}`}
                      onClick={() => {
                        setSelectedDoctor(doc);
                        setModalMode('view');
                      }}
                    >
                      <FiEye />
                    </button>
                    {permissions.canManageDoctors ? (
                      <>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit availability & leave"
                          aria-label={`Edit ${doc.name}`}
                          onClick={() => openEditDoctor(doc)}
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Delete doctor"
                          aria-label={`Delete ${doc.name}`}
                          onClick={() => {
                            setSelectedDoctor(doc);
                            setModalMode('delete');
                          }}
                        >
                          <FiTrash2 />
                        </button>
                      </>
                    ) : null}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="12" className="empty-table-cell">
                  No doctors match your search or filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* View Doctor Profile & Slot Availability (Read-Only Viewing) */}
      <Modal
        isOpen={modalMode === 'view' && Boolean(activeDoctor) && Boolean(activeDocScheduleInfo)}
        onClose={() => setModalMode(null)}
        title={activeDoctor?.name || 'Doctor Profile'}
        subtitle={`${activeDoctor?.id} · ${activeDoctor?.specialty} · ${activeDoctor?.department}`}
        size="lg"
      >
        {activeDoctor && activeDocScheduleInfo ? (
          <>
            <div className="hms-detail-grid">
              <div className="hms-detail-item"><span>Availability Status</span><strong>{activeDoctor.status}</strong></div>
              <div className="hms-detail-item"><span>Leave Status</span><strong>{activeDoctor.leaveStatus}{activeDoctor.leaveNote ? ` (${activeDoctor.leaveNote})` : ''}</strong></div>
              <div className="hms-detail-item"><span>Working Days</span><strong>{activeDoctor.days}</strong></div>
              <div className="hms-detail-item"><span>Working Hours</span><strong>{activeDoctor.workingHours}</strong></div>
              <div className="hms-detail-item"><span>Contact Number</span><strong>{activeDoctor.phone}</strong></div>
              <div className="hms-detail-item"><span>Email</span><strong>{activeDoctor.email}</strong></div>
              <div className="hms-detail-item"><span>Room</span><strong>{activeDoctor.room}</strong></div>
              <div className="hms-detail-item"><span>Experience</span><strong>{activeDoctor.experience}</strong></div>
            </div>

            <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <h4 className="hms-section-subtitle" style={{ margin: 0 }}>
                Appointment Timings for {displaySlotDate}
              </h4>
              <input
                type="date"
                aria-label="Inspect slots on date"
                value={slotDate}
                onChange={(e) => setSlotDate(e.target.value)}
              />
            </div>

            <div className="slot-grid">
              {activeDocScheduleInfo.slotDetails.map((slot) => (
                <div
                  key={slot.time}
                  className={`slot-btn ${
                    slot.status === 'Booked'
                      ? 'booked'
                      : slot.status === 'Available'
                        ? 'available'
                        : 'unavailable'
                  }`}
                  style={{ cursor: 'default' }}
                >
                  {slot.time} · {slot.status}
                </div>
              ))}
            </div>

            <h4 className="hms-section-subtitle">Scheduled Appointments ({activeDocAppointments.length})</h4>
            <div className="hms-inline-list">
              {activeDocAppointments.length > 0 ? (
                activeDocAppointments.map((apt) => (
                  <div key={apt.id} className="hms-inline-row">
                    <span><strong>{apt.id}</strong> · {apt.patient} ({apt.type})</span>
                    <span>{apt.date} at {apt.time} ({apt.status})</span>
                  </div>
                ))
              ) : (
                <div className="hms-inline-row">No upcoming appointments booked.</div>
              )}
            </div>

            <div className="hms-form-actions">
              {permissions.canManageDoctors ? (
                <button type="button" className="secondary-btn" onClick={() => openEditDoctor(activeDoctor)}>
                  Manage Availability &amp; Leave
                </button>
              ) : null}
              <button type="button" className="primary-sm" onClick={() => setModalMode(null)}>
                Close
              </button>
            </div>
          </>
        ) : null}
      </Modal>

      {/* Admin Add / Edit Doctor & Leave Schedule Modal */}
      <Modal
        isOpen={(modalMode === 'add' || modalMode === 'edit') && permissions.canManageDoctors}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? `Manage Availability & Profile — ${activeDoctor?.name}` : 'Add Doctor'}
        subtitle="Configure department, working schedule, leave status, and login credentials"
        size="lg"
      >
        <form onSubmit={handleSaveDoctor}>
          <div className="hms-form-grid">
            <div className="hms-form-field">
              <label htmlFor="doc-id">Doctor ID</label>
              <input
                id="doc-id"
                type="text"
                value={doctorForm.id}
                readOnly={modalMode === 'edit'}
                onChange={(e) => setDoctorForm((p) => ({ ...p, id: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="doc-name">Doctor Name *</label>
              <input
                id="doc-name"
                type="text"
                value={doctorForm.name}
                onChange={(e) => setDoctorForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="doc-spec">Specialization *</label>
              <input
                id="doc-spec"
                type="text"
                value={doctorForm.specialty}
                onChange={(e) => setDoctorForm((p) => ({ ...p, specialty: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="doc-dept">Department</label>
              <select
                id="doc-dept"
                value={doctorForm.department}
                onChange={(e) => setDoctorForm((p) => ({ ...p, department: e.target.value }))}
              >
                {hospitalDepartments.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="doc-status">Availability Status</label>
              <select
                id="doc-status"
                value={doctorForm.status}
                onChange={(e) =>
                  setDoctorForm((p) => ({
                    ...p,
                    status: e.target.value,
                    leaveStatus: e.target.value === 'On Leave' ? 'On Leave' : 'Active',
                  }))
                }
              >
                <option value="Available">Available</option>
                <option value="Booked">Booked</option>
                <option value="On Leave">On Leave</option>
                <option value="Unavailable">Unavailable</option>
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="doc-leave">Leave Status</label>
              <select
                id="doc-leave"
                value={doctorForm.leaveStatus}
                onChange={(e) => setDoctorForm((p) => ({ ...p, leaveStatus: e.target.value }))}
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="doc-days">Working Days</label>
              <input
                id="doc-days"
                type="text"
                value={doctorForm.days}
                onChange={(e) => setDoctorForm((p) => ({ ...p, days: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="doc-hours">Working Hours</label>
              <input
                id="doc-hours"
                type="text"
                value={doctorForm.workingHours}
                onChange={(e) => setDoctorForm((p) => ({ ...p, workingHours: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="doc-phone">Contact Number</label>
              <input
                id="doc-phone"
                type="tel"
                value={doctorForm.phone}
                onChange={(e) => setDoctorForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="doc-email">Email</label>
              <input
                id="doc-email"
                type="email"
                value={doctorForm.email}
                onChange={(e) => setDoctorForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="doc-room">Room</label>
              <input
                id="doc-room"
                type="text"
                value={doctorForm.room}
                onChange={(e) => setDoctorForm((p) => ({ ...p, room: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="doc-leave-note">Leave Reason / Dates</label>
              <input
                id="doc-leave-note"
                type="text"
                placeholder="Optional leave schedule notes"
                value={doctorForm.leaveNote}
                onChange={(e) => setDoctorForm((p) => ({ ...p, leaveNote: e.target.value }))}
              />
            </div>
            {modalMode === 'add' ? (
              <div className="hms-form-field full-width">
                <label htmlFor="doc-init-pass">Initial Login Password (optional, defaults to org policy)</label>
                <input
                  id="doc-init-pass"
                  type="password"
                  value={doctorForm.initialPassword}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, initialPassword: e.target.value }))}
                />
              </div>
            ) : null}
          </div>

          {modalMode === 'edit' && activeDoctor ? (
            <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: '8px', background: '#F0F7F5', border: '1px solid #DFEAE6' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#193D3B' }}>
                Doctor Login Account Status: <strong>{activeDoctor.loginStatus || 'Active'}</strong>
              </span>
              <button
                type="button"
                className="secondary-btn"
                onClick={() =>
                  toggleAccountStatus(
                    activeDoctor.id,
                    (activeDoctor.loginStatus || 'Active') === 'Active' ? 'Inactive' : 'Active'
                  )
                }
              >
                {(activeDoctor.loginStatus || 'Active') === 'Active' ? 'Deactivate Login' : 'Activate Login'}
              </button>
            </div>
          ) : null}

          {formError ? <div className="hms-form-error">{formError}</div> : null}

          <div className="hms-form-actions">
            <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              Save Doctor
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={modalMode === 'delete' && Boolean(activeDoctor)}
        onClose={() => setModalMode(null)}
        title="Delete Doctor"
        subtitle="Remove doctor from medical staff directory"
        size="sm"
      >
        <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: '#193D3B' }}>
          Delete <strong>{activeDoctor?.name}</strong> ({activeDoctor?.id})?
        </p>
        <div className="hms-form-actions">
          <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="danger-sm"
            onClick={() => {
              deleteDoctor(activeDoctor.id);
              setModalMode(null);
            }}
          >
            Delete Doctor
          </button>
        </div>
      </Modal>
    </>
  );
}

export default DoctorsPage;
