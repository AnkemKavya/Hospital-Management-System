import { useEffect, useMemo, useState } from 'react';
import { FiEye, FiEdit2, FiXCircle, FiSearch } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import Modal from '../../components/Modal/Modal';
import { useHospital } from '../../context/HospitalContext';
import {
  formatDisplayDate,
  formatTime12h,
  nextSequentialId,
  toInputDate,
  toInputTime,
} from '../../utils/formatters';
import './AppointmentsPage.css';

function AppointmentsPage() {
  const {
    appointments,
    patients,
    doctors,
    settings,
    focusedRecord,
    setFocusedRecord,
    bookAppointment,
    updateAppointment,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalMode, setModalMode] = useState(null); // 'book' | 'edit' | 'view'
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    id: '',
    patient: '',
    doctor: '',
    date: '2026-09-12',
    time: '09:30',
    type: 'Consultation',
    reason: '',
    status: 'Confirmed',
  });

  const openBookModal = () => {
    setFormError('');
    setSelectedAppointment(null);
    const availableDoc = doctors.find((d) => d.status !== 'On Leave') || doctors[0];
    setFormData({
      id: nextSequentialId(appointments, 'id', 'APT-', 201, 3),
      patient: patients[0]?.name || '',
      doctor: availableDoc?.name || '',
      date: '2026-09-12',
      time: '10:30',
      type: 'Consultation',
      reason: '',
      status: 'Confirmed',
    });
    setModalMode('book');
  };

  useEffect(() => {
    if (!focusedRecord) return;
    if (focusedRecord.action === 'new') {
      openBookModal();
      setFocusedRecord(null);
    } else if (focusedRecord.query) {
      setSearch(focusedRecord.query);
      setStatusFilter('All');
      setFocusedRecord(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedRecord]);

  const openEditModal = (apt) => {
    setFormError('');
    setSelectedAppointment(apt);
    setFormData({
      id: apt.id,
      patient: apt.patient,
      doctor: apt.doctor,
      date: toInputDate(apt.date) || '2026-09-12',
      time: toInputTime(apt.time) || '09:30',
      type: apt.type,
      reason: apt.reason || '',
      status: apt.status,
    });
    setModalMode('edit');
  };

  const summary = useMemo(() => {
    const activeTotal = appointments.filter((a) => a.status !== 'Cancelled').length;
    const confirmed = appointments.filter((a) => a.status === 'Confirmed').length;
    const pending = appointments.filter((a) => a.status === 'Scheduled' || a.status === 'In Progress').length;
    return { activeTotal, confirmed, pending };
  }, [appointments]);

  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((a) => {
      const matchesStatus = statusFilter === 'All' || a.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        a.id.toLowerCase().includes(q) ||
        a.patient.toLowerCase().includes(q) ||
        a.doctor.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q)
      );
    });
  }, [appointments, search, statusFilter]);

  const handleSave = (e) => {
    e.preventDefault();
    if (!formData.patient) {
      setFormError('Please select a patient.');
      return;
    }
    if (!formData.doctor) {
      setFormError('Please select a doctor.');
      return;
    }
    if (!formData.date || !formData.time) {
      setFormError('Date and time are required.');
      return;
    }

    const payload = {
      ...formData,
      date: formatDisplayDate(formData.date, settings.preferences.dateFormat),
      time: formatTime12h(formData.time),
      reason: formData.reason.trim() || `${formData.type} visit`,
    };

    if (modalMode === 'edit' && selectedAppointment) {
      updateAppointment(selectedAppointment.id, payload);
      setModalMode(null);
      return;
    }

    const res = bookAppointment(payload);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setModalMode(null);
  };

  return (
    <>
      <TopBar title="Appointments" subtitle="Today — Sep 11, 2026" />

      <div className="summary-row">
        <div className="summary-box blue"><span>Scheduled Visits</span><strong>{summary.activeTotal}</strong></div>
        <div className="summary-box green"><span>Confirmed</span><strong>{summary.confirmed}</strong></div>
        <div className="summary-box orange"><span>Pending / In Progress</span><strong>{summary.pending}</strong></div>
      </div>

      <div className="toolbar">
        <div className="search-input">
          <FiSearch />
          <input
            type="text"
            aria-label="Search appointments"
            placeholder="Search by appointment ID, patient or doctor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="tabs" role="tablist" aria-label="Filter appointments by status">
          {['All', 'Confirmed', 'In Progress', 'Scheduled', 'Cancelled'].map((tab) => (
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
      </div>

      <div className="table-card appointments-panel">
        <div className="panel-header with-action">
          <h3>Upcoming Appointments</h3>
          <button type="button" className="primary-btn small-btn" onClick={openBookModal}>
            + Book
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Patient</th>
              <th>Doctor</th>
              <th>Date</th>
              <th>Time</th>
              <th>Type</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAppointments.length > 0 ? (
              filteredAppointments.map((a) => (
                <tr key={a.id}>
                  <td>{a.id}</td>
                  <td>{a.patient}</td>
                  <td>{a.doctor}</td>
                  <td>{a.date}</td>
                  <td>{a.time}</td>
                  <td>{a.type}</td>
                  <td>
                    <span
                      className={`pill ${
                        a.status === 'Confirmed'
                          ? 'active'
                          : a.status === 'In Progress'
                            ? 'warning'
                            : a.status === 'Cancelled'
                              ? 'critical'
                              : 'soft'
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="icon-btn"
                      title="View appointment"
                      aria-label={`View ${a.id}`}
                      onClick={() => {
                        setSelectedAppointment(a);
                        setModalMode('view');
                      }}
                    >
                      <FiEye />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Edit appointment"
                      aria-label={`Edit ${a.id}`}
                      onClick={() => openEditModal(a)}
                    >
                      <FiEdit2 />
                    </button>
                    {a.status !== 'Cancelled' ? (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Cancel appointment"
                        aria-label={`Cancel ${a.id}`}
                        onClick={() => updateAppointment(a.id, { status: 'Cancelled' })}
                      >
                        <FiXCircle />
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="empty-table-cell">
                  No appointments match your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={modalMode === 'book' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? `Edit Appointment — ${selectedAppointment?.id}` : 'Book Appointment'}
        subtitle="Schedule a consultation with real-time doctor availability checks"
        size="md"
      >
        <form onSubmit={handleSave}>
          <div className="hms-form-grid">
            <div className="hms-form-field">
              <label htmlFor="apt-id">Appointment ID</label>
              <input
                id="apt-id"
                type="text"
                value={formData.id}
                readOnly={modalMode === 'edit'}
                onChange={(e) => setFormData((prev) => ({ ...prev, id: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="apt-patient">Select Patient *</label>
              <select
                id="apt-patient"
                value={formData.patient}
                onChange={(e) => setFormData((prev) => ({ ...prev, patient: e.target.value }))}
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.name}>{p.name} ({p.id})</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="apt-doctor">Select Doctor *</label>
              <select
                id="apt-doctor"
                value={formData.doctor}
                onChange={(e) => setFormData((prev) => ({ ...prev, doctor: e.target.value }))}
              >
                {doctors.map((d) => (
                  <option key={d.id || d.name} value={d.name}>
                    {d.name} — {d.specialty} ({d.status})
                  </option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="apt-type">Appointment Type</label>
              <select
                id="apt-type"
                value={formData.type}
                onChange={(e) => setFormData((prev) => ({ ...prev, type: e.target.value }))}
              >
                <option value="Consultation">Consultation</option>
                <option value="Follow-up">Follow-up</option>
                <option value="Emergency">Emergency</option>
                <option value="Check-up">Check-up</option>
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="apt-date">Appointment Date *</label>
              <input
                id="apt-date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="apt-time">Appointment Time *</label>
              <input
                id="apt-time"
                type="time"
                value={formData.time}
                onChange={(e) => setFormData((prev) => ({ ...prev, time: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="apt-status">Appointment Status</label>
              <select
                id="apt-status"
                value={formData.status}
                onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
              >
                <option value="Confirmed">Confirmed</option>
                <option value="In Progress">In Progress</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <div className="hms-form-field full-width">
              <label htmlFor="apt-reason">Reason for Visit</label>
              <textarea
                id="apt-reason"
                rows="2"
                placeholder="Symptoms, review purpose, or follow-up notes..."
                value={formData.reason}
                onChange={(e) => setFormData((prev) => ({ ...prev, reason: e.target.value }))}
              />
            </div>
          </div>

          {formError ? <div className="hms-form-error">{formError}</div> : null}

          <div className="hms-form-actions">
            <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              {modalMode === 'edit' ? 'Update Appointment' : 'Book Appointment'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={modalMode === 'view' && Boolean(selectedAppointment)}
        onClose={() => setModalMode(null)}
        title={`Appointment ${selectedAppointment?.id}`}
        subtitle={`${selectedAppointment?.patient} with ${selectedAppointment?.doctor}`}
        size="sm"
      >
        {selectedAppointment ? (
          <>
            <div className="hms-detail-grid">
              <div className="hms-detail-item"><span>Patient</span><strong>{selectedAppointment.patient}</strong></div>
              <div className="hms-detail-item"><span>Doctor</span><strong>{selectedAppointment.doctor}</strong></div>
              <div className="hms-detail-item"><span>Date</span><strong>{selectedAppointment.date}</strong></div>
              <div className="hms-detail-item"><span>Time</span><strong>{selectedAppointment.time}</strong></div>
              <div className="hms-detail-item"><span>Type</span><strong>{selectedAppointment.type}</strong></div>
              <div className="hms-detail-item"><span>Status</span><strong>{selectedAppointment.status}</strong></div>
              <div className="hms-detail-item full-width"><span>Reason for Visit</span><strong>{selectedAppointment.reason || '—'}</strong></div>
            </div>
            <div className="hms-form-actions">
              <button type="button" className="secondary-btn" onClick={() => openEditModal(selectedAppointment)}>
                Edit
              </button>
              <button type="button" className="primary-sm" onClick={() => setModalMode(null)}>
                Close
              </button>
            </div>
          </>
        ) : null}
      </Modal>
    </>
  );
}

export default AppointmentsPage;
