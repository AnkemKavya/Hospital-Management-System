import { useEffect, useMemo, useState } from 'react';
import { FiSearch } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import Modal from '../../components/Modal/Modal';
import { useHospital } from '../../context/HospitalContext';
import { formatDisplayDate, formatTime12h, nextSequentialId } from '../../utils/formatters';
import './DoctorsPage.css';

function DoctorsPage() {
  const {
    doctors,
    patients,
    appointments,
    permissions,
    settings,
    focusedRecord,
    setFocusedRecord,
    addDoctor,
    updateDoctor,
    deleteDoctor,
    bookAppointment,
    updateAppointment,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalMode, setModalMode] = useState(null); // 'profile' | 'editProfile' | 'schedule' | 'addDoctor' | 'deleteDoctor'
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [formError, setFormError] = useState('');

  const [doctorForm, setDoctorForm] = useState({
    id: '',
    name: '',
    specialty: '',
    status: 'Available',
    patients: '0',
    experience: '',
    rating: '4.8',
    days: 'Mon-Fri',
    email: '',
    phone: '',
    room: '',
  });

  const [scheduleForm, setScheduleForm] = useState({
    patient: patients[0]?.name || '',
    date: '2026-09-12',
    time: '10:30',
    type: 'Consultation',
    reason: '',
  });

  useEffect(() => {
    if (!focusedRecord) return;
    if (focusedRecord.query) {
      setSearch(focusedRecord.query);
      setStatusFilter('All');
      setFocusedRecord(null);
    }
  }, [focusedRecord, setFocusedRecord]);

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((doc) => {
      const matchesStatus = statusFilter === 'All' || doc.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.days.toLowerCase().includes(q) ||
        String(doc.id || '').toLowerCase().includes(q)
      );
    });
  }, [doctors, search, statusFilter]);

  const activeDoctor = useMemo(
    () => (selectedDoctor ? doctors.find((d) => d.id === selectedDoctor.id) || selectedDoctor : null),
    [doctors, selectedDoctor]
  );

  const doctorAppointments = useMemo(() => {
    if (!activeDoctor) return [];
    return appointments.filter((a) => a.doctor === activeDoctor.name);
  }, [appointments, activeDoctor]);

  const openAddDoctor = () => {
    setFormError('');
    setSelectedDoctor(null);
    setDoctorForm({
      id: nextSequentialId(doctors, 'id', 'DOC-', 1, 3),
      name: '',
      specialty: 'Cardiology',
      status: 'Available',
      patients: '0',
      experience: '5 yrs',
      rating: '4.8',
      days: 'Mon-Fri',
      email: '',
      phone: '',
      room: 'OPD-210',
    });
    setModalMode('addDoctor');
  };

  const openProfile = (doc) => {
    setFormError('');
    setSelectedDoctor(doc);
    setDoctorForm({
      id: doc.id,
      name: doc.name,
      specialty: doc.specialty,
      status: doc.status,
      patients: doc.patients,
      experience: doc.experience,
      rating: doc.rating,
      days: doc.days,
      email: doc.email || '',
      phone: doc.phone || '',
      room: doc.room || '',
    });
    setModalMode('profile');
  };

  const openSchedule = (doc) => {
    setFormError('');
    setSelectedDoctor(doc);
    setScheduleForm({
      patient: patients[0]?.name || '',
      date: '2026-09-12',
      time: '10:30',
      type: 'Consultation',
      reason: '',
    });
    setModalMode('schedule');
  };

  const handleSaveDoctor = (e) => {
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
      email: doctorForm.email.trim(),
      phone: doctorForm.phone.trim(),
      room: doctorForm.room.trim(),
    };

    if (modalMode === 'editProfile' && activeDoctor) {
      updateDoctor(activeDoctor.id, payload);
      setModalMode('profile');
    } else {
      addDoctor(payload);
      setModalMode(null);
    }
  };

  const handleBookFromSchedule = (e) => {
    e.preventDefault();
    if (!activeDoctor) return;
    if (!scheduleForm.patient) {
      setFormError('Please select a patient.');
      return;
    }
    const res = bookAppointment({
      patient: scheduleForm.patient,
      doctor: activeDoctor.name,
      date: formatDisplayDate(scheduleForm.date, settings.preferences.dateFormat),
      time: formatTime12h(scheduleForm.time),
      type: scheduleForm.type,
      reason: scheduleForm.reason.trim() || `${scheduleForm.type} consultation`,
      status: 'Confirmed',
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setFormError('');
    setScheduleForm((prev) => ({ ...prev, reason: '' }));
  };

  return (
    <>
      <TopBar title="Doctors" subtitle="Medical staff directory" />

      <div className="toolbar">
        <div className="search-input">
          <FiSearch />
          <input
            type="text"
            aria-label="Search doctors"
            placeholder="Search doctors by name, specialty or days..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="tabs" role="tablist" aria-label="Filter doctors by availability">
          {['All', 'Available', 'In Surgery', 'On Leave'].map((tab) => (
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
        {permissions.canManageDoctors ? (
          <button type="button" className="primary-btn" onClick={openAddDoctor}>
            + Add Doctor
          </button>
        ) : null}
      </div>

      <div className="doctor-grid">
        {filteredDoctors.length > 0 ? (
          filteredDoctors.map((doc) => (
            <div className="doctor-card" key={doc.id || doc.name}>
              <div className="doctor-header">
                <div className="doctor-avatar">{doc.initials}</div>
                <div className="doctor-title">
                  <div className="doctor-name">{doc.name}</div>
                  <div className="doctor-specialty">{doc.specialty}</div>
                </div>
                <span className={`status-label ${doc.status === 'Available' ? 'available' : doc.status === 'On Leave' ? 'leave' : 'busy'}`}>
                  {doc.status}
                </span>
              </div>
              <div className="doctor-metrics">
                <div><strong>{doc.patients}</strong><span>Patients</span></div>
                <div><strong>{doc.experience}</strong><span>Experience</span></div>
                <div><strong>★ {doc.rating}</strong><span>Rating</span></div>
              </div>
              <div className="doctor-footer">
                <span>{doc.days}</span>
                <div className="card-actions">
                  <button type="button" className="secondary-btn" onClick={() => openProfile(doc)}>
                    Profile
                  </button>
                  <button type="button" className="primary-sm" onClick={() => openSchedule(doc)}>
                    Schedule
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="panel" style={{ padding: '20px', gridColumn: '1 / -1', textAlign: 'center', color: '#718381' }}>
            No doctors match your search or availability filter.
          </div>
        )}
      </div>

      {/* Doctor Profile / Edit / Add Modal */}
      <Modal
        isOpen={modalMode === 'profile' || modalMode === 'editProfile' || modalMode === 'addDoctor'}
        onClose={() => setModalMode(null)}
        title={
          modalMode === 'addDoctor'
            ? 'Add Doctor'
            : modalMode === 'editProfile'
              ? `Edit Profile — ${activeDoctor?.name}`
              : activeDoctor?.name || 'Doctor Profile'
        }
        subtitle={
          modalMode === 'addDoctor'
            ? 'Add a specialist to the medical staff directory'
            : `${activeDoctor?.specialty} · ${activeDoctor?.id}`
        }
        size="md"
      >
        {modalMode === 'profile' && activeDoctor ? (
          <>
            <div className="hms-detail-grid">
              <div className="hms-detail-item"><span>Specialization</span><strong>{activeDoctor.specialty}</strong></div>
              <div className="hms-detail-item"><span>Status</span><strong>{activeDoctor.status}</strong></div>
              <div className="hms-detail-item"><span>Experience</span><strong>{activeDoctor.experience}</strong></div>
              <div className="hms-detail-item"><span>Availability</span><strong>{activeDoctor.days}</strong></div>
              <div className="hms-detail-item"><span>Phone</span><strong>{activeDoctor.phone || '—'}</strong></div>
              <div className="hms-detail-item"><span>Email</span><strong>{activeDoctor.email || '—'}</strong></div>
              <div className="hms-detail-item"><span>Consultation Room</span><strong>{activeDoctor.room || '—'}</strong></div>
              <div className="hms-detail-item"><span>Active Patients / Rating</span><strong>{activeDoctor.patients} · ★ {activeDoctor.rating}</strong></div>
            </div>

            <div className="hms-form-actions">
              {permissions.canManageDoctors ? (
                <>
                  <button
                    type="button"
                    className="danger-sm"
                    onClick={() => setModalMode('deleteDoctor')}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setModalMode('editProfile')}
                  >
                    Edit Profile
                  </button>
                </>
              ) : null}
              <button type="button" className="primary-sm" onClick={() => openSchedule(activeDoctor)}>
                View Schedule
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSaveDoctor}>
            <div className="hms-form-grid">
              <div className="hms-form-field">
                <label htmlFor="doc-id">Doctor ID</label>
                <input
                  id="doc-id"
                  type="text"
                  value={doctorForm.id}
                  readOnly={modalMode === 'editProfile'}
                  onChange={(e) => setDoctorForm((prev) => ({ ...prev, id: e.target.value }))}
                />
              </div>
              <div className="hms-form-field">
                <label htmlFor="doc-name">Doctor Name *</label>
                <input
                  id="doc-name"
                  type="text"
                  placeholder="Dr. Meera Krishnan"
                  value={doctorForm.name}
                  onChange={(e) => setDoctorForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="hms-form-field">
                <label htmlFor="doc-spec">Specialization *</label>
                <input
                  id="doc-spec"
                  type="text"
                  value={doctorForm.specialty}
                  onChange={(e) => setDoctorForm((prev) => ({ ...prev, specialty: e.target.value }))}
                />
              </div>
              <div className="hms-form-field">
                <label htmlFor="doc-status">Status</label>
                <select
                  id="doc-status"
                  value={doctorForm.status}
                  onChange={(e) => setDoctorForm((prev) => ({ ...prev, status: e.target.value }))}
                >
                  <option value="Available">Available</option>
                  <option value="In Surgery">In Surgery</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>
              <div className="hms-form-field">
                <label htmlFor="doc-days">Availability Days</label>
                <input
                  id="doc-days"
                  type="text"
                  value={doctorForm.days}
                  onChange={(e) => setDoctorForm((prev) => ({ ...prev, days: e.target.value }))}
                />
              </div>
              <div className="hms-form-field">
                <label htmlFor="doc-exp">Experience</label>
                <input
                  id="doc-exp"
                  type="text"
                  value={doctorForm.experience}
                  onChange={(e) => setDoctorForm((prev) => ({ ...prev, experience: e.target.value }))}
                />
              </div>
              <div className="hms-form-field">
                <label htmlFor="doc-phone">Phone</label>
                <input
                  id="doc-phone"
                  type="tel"
                  value={doctorForm.phone}
                  onChange={(e) => setDoctorForm((prev) => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="hms-form-field">
                <label htmlFor="doc-email">Email</label>
                <input
                  id="doc-email"
                  type="email"
                  value={doctorForm.email}
                  onChange={(e) => setDoctorForm((prev) => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="hms-form-field">
                <label htmlFor="doc-room">Room</label>
                <input
                  id="doc-room"
                  type="text"
                  value={doctorForm.room}
                  onChange={(e) => setDoctorForm((prev) => ({ ...prev, room: e.target.value }))}
                />
              </div>
              <div className="hms-form-field">
                <label htmlFor="doc-rating">Rating</label>
                <input
                  id="doc-rating"
                  type="text"
                  value={doctorForm.rating}
                  onChange={(e) => setDoctorForm((prev) => ({ ...prev, rating: e.target.value }))}
                />
              </div>
            </div>

            {formError ? <div className="hms-form-error">{formError}</div> : null}

            <div className="hms-form-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setModalMode(modalMode === 'editProfile' ? 'profile' : null)}
              >
                Cancel
              </button>
              <button type="submit" className="primary-btn">
                Save Doctor
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Doctor Schedule Modal */}
      <Modal
        isOpen={modalMode === 'schedule' && Boolean(activeDoctor)}
        onClose={() => setModalMode(null)}
        title={`Schedule — ${activeDoctor?.name}`}
        subtitle={`Availability: ${activeDoctor?.days} · Status: ${activeDoctor?.status} · Room: ${activeDoctor?.room || 'OPD'}`}
        size="lg"
      >
        {activeDoctor ? (
          <>
            <h4 className="hms-section-subtitle" style={{ marginTop: 0 }}>
              Assigned Appointments ({doctorAppointments.length})
            </h4>
            <div className="hms-inline-list">
              {doctorAppointments.length > 0 ? (
                doctorAppointments.map((apt) => (
                  <div key={apt.id} className="hms-inline-row">
                    <div>
                      <strong>{apt.patient}</strong> · {apt.type}
                      <div style={{ color: '#718381', fontSize: '0.72rem' }}>
                        {apt.date} at {apt.time} ({apt.id})
                      </div>
                    </div>
                    <select
                      aria-label={`Update status for ${apt.id}`}
                      value={apt.status}
                      onChange={(e) => updateAppointment(apt.id, { status: e.target.value })}
                    >
                      <option value="Confirmed">Confirmed</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Scheduled">Scheduled</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                ))
              ) : (
                <div className="hms-inline-row">No appointments scheduled for {activeDoctor.name} yet.</div>
              )}
            </div>

            <h4 className="hms-section-subtitle">Schedule New Appointment</h4>
            <form onSubmit={handleBookFromSchedule}>
              <div className="hms-form-grid">
                <div className="hms-form-field">
                  <label htmlFor="sched-patient">Patient</label>
                  <select
                    id="sched-patient"
                    value={scheduleForm.patient}
                    onChange={(e) => setScheduleForm((prev) => ({ ...prev, patient: e.target.value }))}
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.name}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="hms-form-field">
                  <label htmlFor="sched-type">Appointment Type</label>
                  <select
                    id="sched-type"
                    value={scheduleForm.type}
                    onChange={(e) => setScheduleForm((prev) => ({ ...prev, type: e.target.value }))}
                  >
                    <option value="Consultation">Consultation</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="Emergency">Emergency</option>
                    <option value="Check-up">Check-up</option>
                  </select>
                </div>
                <div className="hms-form-field">
                  <label htmlFor="sched-date">Date</label>
                  <input
                    id="sched-date"
                    type="date"
                    value={scheduleForm.date}
                    onChange={(e) => setScheduleForm((prev) => ({ ...prev, date: e.target.value }))}
                  />
                </div>
                <div className="hms-form-field">
                  <label htmlFor="sched-time">Time</label>
                  <input
                    id="sched-time"
                    type="time"
                    value={scheduleForm.time}
                    onChange={(e) => setScheduleForm((prev) => ({ ...prev, time: e.target.value }))}
                  />
                </div>
              </div>
              {formError ? <div className="hms-form-error">{formError}</div> : null}
              <div className="hms-form-actions">
                <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
                  Close
                </button>
                <button type="submit" className="primary-btn">
                  Book Slot
                </button>
              </div>
            </form>
          </>
        ) : null}
      </Modal>

      <Modal
        isOpen={modalMode === 'deleteDoctor' && Boolean(activeDoctor)}
        onClose={() => setModalMode('profile')}
        title="Remove Doctor"
        subtitle="Confirm removal from medical staff directory"
        size="sm"
      >
        <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: '#193D3B' }}>
          Remove <strong>{activeDoctor?.name}</strong> from the directory?
        </p>
        <div className="hms-form-actions">
          <button type="button" className="secondary-btn" onClick={() => setModalMode('profile')}>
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
