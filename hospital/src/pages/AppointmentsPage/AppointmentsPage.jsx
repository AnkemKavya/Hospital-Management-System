import { useEffect, useMemo, useState } from 'react';
import { FiEye, FiEdit2, FiXCircle, FiSearch } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import Modal from '../../components/Modal/Modal';
import { useHospital } from '../../context/HospitalContext';
import { hospitalDepartments } from '../../data/mockData';
import {
  formatDisplayDate,
  nextSequentialId,
  toInputDate,
} from '../../utils/formatters';
import './AppointmentsPage.css';

function AppointmentsPage() {
  const {
    visibleAppointments,
    appointments,
    visiblePatients,
    patients,
    doctors,
    permissions,
    settings,
    currentUser,
    role,
    focusedRecord,
    setFocusedRecord,
    getDoctorScheduleInfo,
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
    department: 'Cardiology',
    doctor: '',
    date: '2026-09-12',
    time: '',
    type: 'Consultation',
    reason: '',
    status: 'Confirmed',
  });

  const patientOptions = role === 'Administrator' || role === 'Receptionist' ? patients : visiblePatients;

  const openBookModal = () => {
    setFormError('');
    setSelectedAppointment(null);
    const defaultDept = role === 'Doctor'
      ? (doctors.find((d) => d.name === currentUser.name)?.department || 'Cardiology')
      : 'Cardiology';
    const matchingDocs = doctors.filter(
      (d) =>
        String(d.department || '').toLowerCase() === defaultDept.toLowerCase() ||
        String(d.specialty || '').toLowerCase() === defaultDept.toLowerCase()
    );
    const defaultDoc = role === 'Doctor'
      ? currentUser.name
      : (matchingDocs.find((d) => d.status !== 'On Leave')?.name || matchingDocs[0]?.name || doctors[0]?.name || '');

    setFormData({
      id: nextSequentialId(appointments, 'id', 'APT-', 201, 3),
      patient: patientOptions[0]?.name || patients[0]?.name || '',
      department: defaultDept,
      doctor: defaultDoc,
      date: '2026-09-12',
      time: '',
      type: 'Consultation',
      reason: '',
      status: 'Confirmed',
    });
    setModalMode('book');
  };

  useEffect(() => {
    if (!focusedRecord) return;
    if (focusedRecord.action === 'new' && permissions.canScheduleAppointments) {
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
    const aptDoc = doctors.find((d) => d.name === apt.doctor);
    setFormData({
      id: apt.id,
      patient: apt.patient,
      department: apt.department || aptDoc?.department || 'General Medicine',
      doctor: apt.doctor,
      date: toInputDate(apt.date) || '2026-09-12',
      time: apt.time || '',
      type: apt.type,
      reason: apt.reason || '',
      status: apt.status,
    });
    setModalMode('edit');
  };

  const doctorsInDepartment = useMemo(() => {
    if (!formData.department) return doctors;
    const filtered = doctors.filter(
      (d) =>
        String(d.department || '').toLowerCase() === formData.department.toLowerCase() ||
        String(d.specialty || '').toLowerCase() === formData.department.toLowerCase()
    );
    return filtered;
  }, [doctors, formData.department]);

  const formattedDate = useMemo(
    () => formatDisplayDate(formData.date, settings.preferences.dateFormat),
    [formData.date, settings.preferences.dateFormat]
  );

  const doctorSlotInfo = useMemo(
    () => getDoctorScheduleInfo(formData.doctor, formattedDate),
    [getDoctorScheduleInfo, formData.doctor, formattedDate]
  );

  const summary = useMemo(() => {
    const activeTotal = visibleAppointments.filter((a) => a.status !== 'Cancelled').length;
    const confirmed = visibleAppointments.filter((a) => a.status === 'Confirmed').length;
    const pending = visibleAppointments.filter((a) => a.status === 'Scheduled' || a.status === 'In Progress').length;
    return { activeTotal, confirmed, pending };
  }, [visibleAppointments]);

  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleAppointments.filter((a) => {
      const matchesStatus = statusFilter === 'All' || a.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        a.id.toLowerCase().includes(q) ||
        a.patient.toLowerCase().includes(q) ||
        a.doctor.toLowerCase().includes(q) ||
        String(a.department || '').toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q)
      );
    });
  }, [visibleAppointments, search, statusFilter]);

  const handleDepartmentChange = (nextDept) => {
    const matching = doctors.filter(
      (d) =>
        String(d.department || '').toLowerCase() === nextDept.toLowerCase() ||
        String(d.specialty || '').toLowerCase() === nextDept.toLowerCase()
    );
    const nextDoc = matching.find((d) => d.status !== 'On Leave')?.name || matching[0]?.name || '';
    setFormData((prev) => ({
      ...prev,
      department: nextDept,
      doctor: nextDoc,
      time: '',
    }));
    setFormError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.patient) {
      setFormError('Please select a patient.');
      return;
    }
    if (!formData.department) {
      setFormError('Please select a department.');
      return;
    }
    if (!formData.doctor) {
      setFormError('Please select a doctor in the chosen department.');
      return;
    }
    if (!formData.date) {
      setFormError('Appointment Date is required.');
      return;
    }
    const chosenTime = formData.time || doctorSlotInfo.availableSlots[0] || '';
    if (!chosenTime) {
      setFormError('Please select an available time slot.');
      return;
    }

    const payload = {
      ...formData,
      date: formattedDate,
      time: chosenTime,
      reason: formData.reason.trim() || `${formData.type} visit`,
    };

    if (modalMode === 'edit' && selectedAppointment) {
      const res = await updateAppointment(selectedAppointment.id, payload);
      if (res && res.ok === false) {
        setFormError(res.error);
        return;
      }
      setModalMode(null);
      return;
    }

    const res = await bookAppointment(payload);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setModalMode(null);
  };

  return (
    <>
      <TopBar title="Appointments" subtitle={role === 'Doctor' ? `Schedule for ${currentUser.name}` : 'Today — Sep 11, 2026'} />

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
            placeholder="Search by ID, patient, doctor or department..."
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
          {permissions.canScheduleAppointments ? (
            <button type="button" className="primary-btn small-btn" onClick={openBookModal}>
              + Book
            </button>
          ) : null}
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Patient</th>
              <th>Department</th>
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
                  <td>{a.department || 'General Medicine'}</td>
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
                    {permissions.canScheduleAppointments ? (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Edit appointment"
                        aria-label={`Edit ${a.id}`}
                        onClick={() => openEditModal(a)}
                      >
                        <FiEdit2 />
                      </button>
                    ) : null}
                    {permissions.canScheduleAppointments && a.status !== 'Cancelled' ? (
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
                <td colSpan="9" className="empty-table-cell">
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
        subtitle="Select Department, Doctor, and an available appointment slot"
        size="lg"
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
                {patientOptions.map((p) => (
                  <option key={p.id} value={p.name}>{p.name} ({p.id})</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="apt-department">Department *</label>
              <select
                id="apt-department"
                value={formData.department}
                onChange={(e) => handleDepartmentChange(e.target.value)}
              >
                {hospitalDepartments.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="apt-doctor">Select Doctor *</label>
              <select
                id="apt-doctor"
                value={formData.doctor}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, doctor: e.target.value, time: '' }));
                  setFormError('');
                }}
              >
                {doctorsInDepartment.length > 0 ? (
                  doctorsInDepartment.map((d) => (
                    <option key={d.id || d.name} value={d.name}>
                      {d.name} — {d.specialty} ({d.status})
                    </option>
                  ))
                ) : (
                  <option value="">No doctors available in {formData.department}</option>
                )}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="apt-date">Appointment Date *</label>
              <input
                id="apt-date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value, time: '' }))}
              />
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
            <div className="hms-form-field">
              <label htmlFor="apt-time-display">Selected Time Slot</label>
              <input
                id="apt-time-display"
                type="text"
                readOnly
                placeholder="Pick a slot below"
                value={formData.time || doctorSlotInfo.availableSlots[0] || ''}
              />
            </div>
          </div>

          {formData.doctor && doctorSlotInfo.doctor ? (
            <div className="hms-form-field" style={{ marginTop: '10px' }}>
              <label>
                {doctorSlotInfo.doctor.name} Availability ({doctorSlotInfo.doctor.days} · {doctorSlotInfo.doctor.workingHours})
              </label>
              <div className="slot-grid">
                {doctorSlotInfo.slotDetails.map((slot) => {
                  const isCurrentEditSlot = modalMode === 'edit' && selectedAppointment?.time === slot.time && selectedAppointment?.date === formattedDate;
                  const isAvailable = slot.status === 'Available' || isCurrentEditSlot;
                  const activeTime = formData.time || doctorSlotInfo.availableSlots[0];
                  const isSelected = activeTime === slot.time && isAvailable;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!isAvailable}
                      className={`slot-btn ${
                        isSelected
                          ? 'selected'
                          : slot.status === 'Booked' && !isCurrentEditSlot
                            ? 'booked'
                            : isAvailable
                              ? 'available'
                              : 'unavailable'
                      }`}
                      onClick={() => {
                        setFormData((prev) => ({ ...prev, time: slot.time }));
                        setFormError('');
                      }}
                    >
                      {slot.time}
                      {slot.status === 'Booked' && !isCurrentEditSlot ? ' (Booked)' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="hms-form-field full-width" style={{ marginTop: '10px' }}>
            <label htmlFor="apt-reason">Reason for Visit</label>
            <textarea
              id="apt-reason"
              rows="2"
              placeholder="Symptoms, review purpose, or follow-up notes..."
              value={formData.reason}
              onChange={(e) => setFormData((prev) => ({ ...prev, reason: e.target.value }))}
            />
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
        subtitle={`${selectedAppointment?.patient} · ${selectedAppointment?.department || 'General Medicine'}`}
        size="sm"
      >
        {selectedAppointment ? (
          <>
            <div className="hms-detail-grid">
              <div className="hms-detail-item"><span>Patient</span><strong>{selectedAppointment.patient}</strong></div>
              <div className="hms-detail-item"><span>Department</span><strong>{selectedAppointment.department || 'General Medicine'}</strong></div>
              <div className="hms-detail-item"><span>Doctor</span><strong>{selectedAppointment.doctor}</strong></div>
              <div className="hms-detail-item"><span>Date</span><strong>{selectedAppointment.date}</strong></div>
              <div className="hms-detail-item"><span>Time</span><strong>{selectedAppointment.time}</strong></div>
              <div className="hms-detail-item"><span>Type / Status</span><strong>{selectedAppointment.type} · {selectedAppointment.status}</strong></div>
              <div className="hms-detail-item full-width"><span>Reason for Visit</span><strong>{selectedAppointment.reason || '—'}</strong></div>
            </div>
            <div className="hms-form-actions">
              {permissions.canScheduleAppointments ? (
                <button type="button" className="secondary-btn" onClick={() => openEditModal(selectedAppointment)}>
                  Edit
                </button>
              ) : null}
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
