import { useEffect, useMemo, useState } from 'react';
import { FiEye, FiEdit2, FiTrash2, FiSearch, FiCalendar } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import Modal from '../../components/Modal/Modal';
import { useHospital } from '../../context/HospitalContext';
import { hospitalDepartments } from '../../data/mockData';
import { formatINR } from '../../utils/currency';
import { formatDisplayDate, nextSequentialId, toInputDate } from '../../utils/formatters';
import './PatientsPage.css';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function PatientsPage() {
  const {
    visiblePatients,
    patients,
    doctors,
    appointments,
    admissions,
    invoices,
    labRequests,
    prescriptions,
    medicalHistory,
    vitals,
    patientDocuments,
    pharmacy,
    permissions,
    settings,
    currentUser,
    focusedRecord,
    setFocusedRecord,
    getDoctorScheduleInfo,
    fetchPatientProfile,
    addPatient,
    updatePatient,
    deletePatient,
    bookAppointment,
    addMedicalHistory,
    addPrescription,
    addVitalRecord,
    addPatientDocument,
    addLabRequest,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | 'view' | 'delete' | 'schedule'
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [remoteProfile, setRemoteProfile] = useState(null);
  const [profileTab, setProfileTab] = useState('personal');
  const [formError, setFormError] = useState('');

  // Patient registration/edit state
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    age: '',
    gender: 'Female',
    blood: 'O+',
    email: '',
    phone: '',
    address: '',
    condition: '',
    doctor: doctors[0]?.name || '',
    admitted: '2026-09-11',
    status: 'Active',
  });

  // Doctor scheduling inside Patients page state
  const [scheduleDepartment, setScheduleDepartment] = useState('All');
  const [scheduleDoctor, setScheduleDoctor] = useState('');
  const [scheduleDate, setScheduleDate] = useState('2026-09-12');
  const [scheduleSlot, setScheduleSlot] = useState('');
  const [scheduleType, setScheduleType] = useState('Consultation');
  const [scheduleReason, setScheduleReason] = useState('');

  // Inline clinical action forms inside Patient Details
  const [noteForm, setNoteForm] = useState({ diagnosis: '', notes: '' });
  const [rxForm, setRxForm] = useState({ medicine: pharmacy[0]?.name || '', dosage: '1 tab daily', duration: '7 days' });
  const [vitalForm, setVitalForm] = useState({ bp: '', hr: '', temp: '', spo2: '' });
  const [labForm, setLabForm] = useState({ test: '', category: 'Biochemistry', priority: 'Routine' });
  const [docUpload, setDocUpload] = useState({ name: '', category: 'Medical Report', size: '120 KB' });

  const openAddModal = () => {
    setFormError('');
    setSelectedPatient(null);
    setFormData({
      id: nextSequentialId(patients, 'id', 'P-', 1, 3),
      name: '',
      age: '',
      gender: 'Female',
      blood: 'O+',
      email: '',
      phone: '',
      address: '',
      condition: '',
      doctor: doctors[0]?.name || '',
      admitted: '2026-09-11',
      status: 'Active',
    });
    setModalMode('add');
  };

  const openScheduleModal = (patient) => {
    setFormError('');
    setSelectedPatient(patient);
    const preferredDoc = doctors.find((d) => d.name === patient.doctor) || doctors.find((d) => d.status !== 'On Leave') || doctors[0];
    setScheduleDepartment('All');
    setScheduleDoctor(preferredDoc?.name || '');
    setScheduleDate('2026-09-12');
    setScheduleSlot('');
    setScheduleType('Consultation');
    setScheduleReason('');
    setModalMode('schedule');
  };

  useEffect(() => {
    if (!focusedRecord) return;
    if (focusedRecord.action === 'new' && permissions.canManagePatients) {
      openAddModal();
      setFocusedRecord(null);
    } else if (focusedRecord.query) {
      setSearch(focusedRecord.query);
      setStatusFilter('All');
      setFocusedRecord(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedRecord]);

  const openEditModal = (patient) => {
    setFormError('');
    setSelectedPatient(patient);
    setFormData({
      id: patient.id,
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
      blood: patient.blood,
      email: patient.email || '',
      phone: patient.phone || '',
      address: patient.address || '',
      condition: patient.condition,
      doctor: patient.doctor,
      admitted: toInputDate(patient.admitted) || '2026-09-11',
      status: patient.status,
    });
    setModalMode('edit');
  };

  const openViewModal = async (patient) => {
    setSelectedPatient(patient);
    setRemoteProfile(null);
    setProfileTab('personal');
    setFormError('');
    setModalMode('view');
    const res = await fetchPatientProfile(patient.id);
    if (res.ok && res.data) {
      setRemoteProfile(res.data);
    }
  };

  const activePatient = useMemo(
    () => (selectedPatient ? visiblePatients.find((p) => p.id === selectedPatient.id) || selectedPatient : null),
    [visiblePatients, selectedPatient]
  );

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visiblePatients.filter((p) => {
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        String(p.condition || '').toLowerCase().includes(q) ||
        String(p.doctor || '').toLowerCase().includes(q) ||
        String(p.email || '').toLowerCase().includes(q) ||
        String(p.phone || '').toLowerCase().includes(q)
      );
    });
  }, [visiblePatients, search, statusFilter]);

  const doctorsForSchedule = useMemo(() => {
    if (scheduleDepartment === 'All') return doctors;
    return doctors.filter(
      (d) =>
        String(d.department || '').toLowerCase() === scheduleDepartment.toLowerCase() ||
        String(d.specialty || '').toLowerCase() === scheduleDepartment.toLowerCase()
    );
  }, [doctors, scheduleDepartment]);

  const scheduleDisplayDate = useMemo(
    () => formatDisplayDate(scheduleDate, settings.preferences.dateFormat),
    [scheduleDate, settings.preferences.dateFormat]
  );

  const doctorAvailability = useMemo(
    () => getDoctorScheduleInfo(scheduleDoctor, scheduleDisplayDate),
    [getDoctorScheduleInfo, scheduleDoctor, scheduleDisplayDate]
  );

  const handleSavePatient = async (e, andSchedule = false) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Patient Name is required.');
      return;
    }
    const ageNum = Number(formData.age);
    if (!formData.age || !Number.isFinite(ageNum) || ageNum < 0 || ageNum > 120) {
      setFormError('Please enter a valid Age between 0 and 120.');
      return;
    }
    if (!formData.condition.trim()) {
      setFormError('Medical Condition is required.');
      return;
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }

    const payload = {
      ...formData,
      name: formData.name.trim(),
      age: String(ageNum),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
      condition: formData.condition.trim(),
      admitted: formatDisplayDate(formData.admitted, settings.preferences.dateFormat),
    };

    if (modalMode === 'edit' && activePatient) {
      const res = await updatePatient(activePatient.id, payload);
      if (res && res.ok === false) {
        setFormError(res.error);
        return;
      }
      setModalMode(null);
      return;
    }

    const created = await addPatient(payload);
    if (andSchedule && created) {
      openScheduleModal(created);
    } else if (created) {
      setModalMode(null);
    }
  };

  const handleConfirmSchedule = async (e) => {
    e.preventDefault();
    if (!activePatient) return;
    if (!scheduleDoctor) {
      setFormError('Please select a doctor.');
      return;
    }
    if (doctorAvailability.isOnLeave) {
      setFormError(`${scheduleDoctor} is currently On Leave. Please select another doctor.`);
      return;
    }
    if (!scheduleSlot) {
      setFormError('Please choose an available time slot.');
      return;
    }

    const res = await bookAppointment({
      patient: activePatient.name,
      doctor: scheduleDoctor,
      department: doctorAvailability.doctor?.department || doctorAvailability.doctor?.specialty,
      date: scheduleDisplayDate,
      time: scheduleSlot,
      type: scheduleType,
      reason: scheduleReason.trim() || `${scheduleType} — ${activePatient.condition}`,
      status: 'Confirmed',
      assignDoctorToPatient: true,
    });

    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    setFormError('');
    setScheduleSlot('');
    setModalMode(null);
  };

  const patientProfileData = useMemo(() => {
    if (!activePatient || modalMode !== 'view') return null;
    if (remoteProfile && remoteProfile.patient?.id === activePatient.id) {
      return {
        appointments: remoteProfile.appointments || [],
        admissions: remoteProfile.admissions || [],
        labs: remoteProfile.laboratoryReports || [],
        prescriptions: remoteProfile.prescriptions || [],
        history: (remoteProfile.medicalHistory || []).map((h) => ({
          id: h.id,
          patient: activePatient.name,
          date: h.date,
          doctor: h.doctorName || activePatient.doctor,
          diagnosis: h.diagnosis,
          notes: h.notes,
        })),
        vitals: (remoteProfile.vitals || []).map((v) => ({
          id: v.id,
          patient: activePatient.name,
          recordedAt: v.recordedAt,
          bp: v.bloodPressure,
          hr: v.heartRate,
          temp: v.temperature,
          spo2: v.spO2,
        })),
        invoices: permissions.canAccessBilling ? (remoteProfile.invoices || []) : [],
        documents: remoteProfile.documents || [],
      };
    }
    const name = activePatient.name;
    return {
      appointments: appointments.filter((a) => a.patient === name),
      admissions: admissions.filter((a) => a.patient === name),
      labs: labRequests.filter((l) => l.patient === name),
      prescriptions: prescriptions.filter((rx) => rx.patient === name),
      history: medicalHistory.filter((h) => h.patient === name),
      vitals: vitals.filter((v) => v.patient === name),
      invoices: permissions.canAccessBilling ? invoices.filter((i) => i.patient === name) : [],
      documents: patientDocuments.filter((d) => d.patient === name),
    };
  }, [
    activePatient,
    modalMode,
    remoteProfile,
    appointments,
    admissions,
    labRequests,
    prescriptions,
    medicalHistory,
    vitals,
    invoices,
    patientDocuments,
    permissions.canAccessBilling,
  ]);

  const profileTabs = useMemo(() => {
    const tabs = [
      { id: 'personal', label: 'Personal & Doctor' },
      { id: 'appointments', label: 'Appointments' },
      { id: 'admissions', label: 'Admissions & Discharge' },
      { id: 'labs', label: 'Laboratory Reports' },
      { id: 'documents', label: 'Documents' },
    ];
    if (permissions.canViewMedicalNotes) {
      tabs.splice(1, 0, { id: 'medical', label: 'Medical History & Vitals' });
      tabs.splice(5, 0, { id: 'prescriptions', label: 'Prescriptions & Medicines' });
    }
    if (permissions.canAccessBilling) {
      tabs.push({ id: 'billing', label: 'Billing & Payments' });
    }
    return tabs;
  }, [permissions.canViewMedicalNotes, permissions.canAccessBilling]);

  return (
    <>
      <TopBar title="Patients" subtitle={`${visiblePatients.length} accessible patient record(s)`} />

      <div className="toolbar">
        <div className="search-input">
          <FiSearch />
          <input
            type="text"
            aria-label="Search patients"
            placeholder="Search patients by name, ID, phone or condition..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="tabs" role="tablist" aria-label="Filter patients by status">
          {['All', 'Active', 'Critical', 'Discharged'].map((tab) => (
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
        {permissions.canManagePatients ? (
          <button type="button" className="primary-btn" onClick={openAddModal}>
            + Add Patient
          </button>
        ) : null}
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Patient ID</th>
              <th>Name</th>
              <th>Age / Gender</th>
              <th>Blood</th>
              <th>Condition</th>
              <th>Doctor</th>
              <th>Admitted</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredPatients.length > 0 ? (
              filteredPatients.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>
                    <div className="patient-cell">
                      <span className="mini-avatar">{p.initials}</span>
                      <div>
                        <button
                          type="button"
                          className="text-button"
                          style={{ padding: 0, textAlign: 'left' }}
                          onClick={() => openViewModal(p)}
                        >
                          <div className="patient-name inline-name">{p.name}</div>
                        </button>
                        <small>{p.email || p.phone}</small>
                      </div>
                    </div>
                  </td>
                  <td>{p.age} / {p.gender}</td>
                  <td>{p.blood}</td>
                  <td>{p.condition}</td>
                  <td>{p.doctor}</td>
                  <td>{p.admitted}</td>
                  <td>
                    <span className={`pill ${p.status === 'Critical' ? 'critical' : p.status === 'Discharged' ? 'muted' : 'active'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="icon-btn"
                      title="View complete patient profile"
                      aria-label={`View ${p.name}`}
                      onClick={() => openViewModal(p)}
                    >
                      <FiEye />
                    </button>
                    {permissions.canScheduleAppointments ? (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Assign Doctor / Schedule Appointment"
                        aria-label={`Schedule Doctor for ${p.name}`}
                        onClick={() => openScheduleModal(p)}
                      >
                        <FiCalendar />
                      </button>
                    ) : null}
                    {permissions.canManagePatients ? (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Edit patient"
                        aria-label={`Edit ${p.name}`}
                        onClick={() => openEditModal(p)}
                      >
                        <FiEdit2 />
                      </button>
                    ) : null}
                    {permissions.canDeletePatients ? (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Delete patient"
                        aria-label={`Delete ${p.name}`}
                        onClick={() => {
                          setSelectedPatient(p);
                          setModalMode('delete');
                        }}
                      >
                        <FiTrash2 />
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="9" className="empty-table-cell">
                  No patients match your current search or access scope.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Patient Modal */}
      <Modal
        isOpen={modalMode === 'add' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? `Edit Patient — ${activePatient?.name}` : 'Add Patient'}
        subtitle="Register patient demographics and assign attending doctor"
        size="lg"
      >
        <form onSubmit={(e) => handleSavePatient(e, false)}>
          <div className="hms-form-grid">
            <div className="hms-form-field">
              <label htmlFor="pt-id">Patient ID</label>
              <input
                id="pt-id"
                type="text"
                value={formData.id}
                readOnly={modalMode === 'edit'}
                onChange={(e) => setFormData((prev) => ({ ...prev, id: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="pt-name">Patient Name *</label>
              <input
                id="pt-name"
                type="text"
                placeholder="e.g. Aarav Sharma"
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="pt-age">Age *</label>
              <input
                id="pt-age"
                type="number"
                min="0"
                max="120"
                value={formData.age}
                onChange={(e) => setFormData((prev) => ({ ...prev, age: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="pt-gender">Gender</label>
              <select
                id="pt-gender"
                value={formData.gender}
                onChange={(e) => setFormData((prev) => ({ ...prev, gender: e.target.value }))}
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="pt-blood">Blood Group</label>
              <select
                id="pt-blood"
                value={formData.blood}
                onChange={(e) => setFormData((prev) => ({ ...prev, blood: e.target.value }))}
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="pt-email">Email</label>
              <input
                id="pt-email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="pt-phone">Phone Number</label>
              <input
                id="pt-phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="pt-condition">Medical Condition *</label>
              <input
                id="pt-condition"
                type="text"
                value={formData.condition}
                onChange={(e) => setFormData((prev) => ({ ...prev, condition: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="pt-doctor">Assigned Doctor</label>
              <select
                id="pt-doctor"
                value={formData.doctor}
                onChange={(e) => setFormData((prev) => ({ ...prev, doctor: e.target.value }))}
              >
                {doctors.map((doc) => (
                  <option key={doc.id || doc.name} value={doc.name}>
                    {doc.name} — {doc.department} ({doc.status})
                  </option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="pt-admitted">Admission Date</label>
              <input
                id="pt-admitted"
                type="date"
                value={formData.admitted}
                onChange={(e) => setFormData((prev) => ({ ...prev, admitted: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="pt-status">Patient Status</label>
              <select
                id="pt-status"
                value={formData.status}
                onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
              >
                <option value="Active">Active</option>
                <option value="Critical">Critical</option>
                <option value="Discharged">Discharged</option>
              </select>
            </div>
            <div className="hms-form-field full-width">
              <label htmlFor="pt-address">Address</label>
              <input
                id="pt-address"
                type="text"
                value={formData.address}
                onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
              />
            </div>
          </div>

          {formError ? <div className="hms-form-error">{formError}</div> : null}

          <div className="hms-form-actions">
            <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
              Cancel
            </button>
            {modalMode === 'add' && permissions.canScheduleAppointments ? (
              <button
                type="button"
                className="secondary-btn"
                onClick={(e) => handleSavePatient(e, true)}
              >
                Save &amp; Schedule Doctor
              </button>
            ) : null}
            <button type="submit" className="primary-btn">
              Save Patient
            </button>
          </div>
        </form>
      </Modal>

      {/* Schedule Doctor from Patients Page Modal */}
      <Modal
        isOpen={modalMode === 'schedule' && Boolean(activePatient)}
        onClose={() => setModalMode(null)}
        title={`Assign & Schedule Doctor — ${activePatient?.name}`}
        subtitle={`Patient ${activePatient?.id} · ${activePatient?.condition}`}
        size="lg"
      >
        {activePatient ? (
          <form onSubmit={handleConfirmSchedule}>
            <div className="hms-form-grid">
              <div className="hms-form-field">
                <label htmlFor="ps-dept">Specialization / Department</label>
                <select
                  id="ps-dept"
                  value={scheduleDepartment}
                  onChange={(e) => {
                    const dept = e.target.value;
                    setScheduleDepartment(dept);
                    const matching = dept === 'All'
                      ? doctors
                      : doctors.filter(
                          (d) =>
                            String(d.department || '').toLowerCase() === dept.toLowerCase() ||
                            String(d.specialty || '').toLowerCase() === dept.toLowerCase()
                        );
                    setScheduleDoctor(matching[0]?.name || '');
                    setScheduleSlot('');
                  }}
                >
                  <option value="All">All Specializations / Departments</option>
                  {hospitalDepartments.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="hms-form-field">
                <label htmlFor="ps-doc">Select Doctor</label>
                <select
                  id="ps-doc"
                  value={scheduleDoctor}
                  onChange={(e) => {
                    setScheduleDoctor(e.target.value);
                    setScheduleSlot('');
                    setFormError('');
                  }}
                >
                  {doctorsForSchedule.length > 0 ? (
                    doctorsForSchedule.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name} ({d.specialty} · {d.status})
                      </option>
                    ))
                  ) : (
                    <option value="">No doctors in this department</option>
                  )}
                </select>
              </div>
              <div className="hms-form-field">
                <label htmlFor="ps-date">Appointment Date</label>
                <input
                  id="ps-date"
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => {
                    setScheduleDate(e.target.value);
                    setScheduleSlot('');
                  }}
                />
              </div>
              <div className="hms-form-field">
                <label htmlFor="ps-type">Appointment Type</label>
                <select
                  id="ps-type"
                  value={scheduleType}
                  onChange={(e) => setScheduleType(e.target.value)}
                >
                  <option value="Consultation">Consultation</option>
                  <option value="Follow-up">Follow-up</option>
                  <option value="Emergency">Emergency</option>
                  <option value="Check-up">Check-up</option>
                </select>
              </div>
            </div>

            {doctorAvailability.doctor ? (
              <div className="hms-detail-item" style={{ marginTop: '10px' }}>
                <span>Doctor Schedule &amp; Availability</span>
                <strong>
                  {doctorAvailability.doctor.name} · {doctorAvailability.doctor.days} ({doctorAvailability.doctor.workingHours}) · Status: {doctorAvailability.doctor.status}
                </strong>
                {doctorAvailability.isOnLeave ? (
                  <small style={{ color: '#b83c3c', marginTop: '2px' }}>
                    On Leave{doctorAvailability.doctor.leaveNote ? ` — ${doctorAvailability.doctor.leaveNote}` : ''}. Cannot book slots.
                  </small>
                ) : !doctorAvailability.isWorkingDay ? (
                  <small style={{ color: '#b83c3c', marginTop: '2px' }}>
                    {scheduleDisplayDate} is outside {doctorAvailability.doctor.name}&rsquo;s working days ({doctorAvailability.doctor.days}).
                  </small>
                ) : null}
              </div>
            ) : null}

            <div className="hms-form-field" style={{ marginTop: '10px' }}>
              <label>Available &amp; Booked Time Slots ({scheduleDisplayDate})</label>
              <div className="slot-grid">
                {doctorAvailability.slotDetails.map((slot) => {
                  const isAvailable = slot.status === 'Available';
                  const isSelected = scheduleSlot === slot.time && isAvailable;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!isAvailable}
                      title={
                        slot.appointment
                          ? `Booked by ${slot.appointment.patient}`
                          : slot.status
                      }
                      className={`slot-btn ${
                        isSelected
                          ? 'selected'
                          : slot.status === 'Booked'
                            ? 'booked'
                            : isAvailable
                              ? 'available'
                              : 'unavailable'
                      }`}
                      onClick={() => {
                        setScheduleSlot(slot.time);
                        setFormError('');
                      }}
                    >
                      {slot.time}
                      {slot.status === 'Booked' ? ' (Booked)' : ''}
                    </button>
                  );
                })}
              </div>
              <div className="slot-legend">
                <span className="slot-legend-item"><i className="slot-legend-dot avail" /> Available</span>
                <span className="slot-legend-item"><i className="slot-legend-dot booked" /> Already Booked</span>
                <span className="slot-legend-item"><i className="slot-legend-dot unavail" /> Unavailable / Leave</span>
              </div>
            </div>

            <div className="hms-form-field" style={{ marginTop: '10px' }}>
              <label htmlFor="ps-reason">Consultation Reason / Notes</label>
              <input
                id="ps-reason"
                type="text"
                placeholder="Reason for visit"
                value={scheduleReason}
                onChange={(e) => setScheduleReason(e.target.value)}
              />
            </div>

            {formError ? <div className="hms-form-error">{formError}</div> : null}

            <div className="hms-form-actions">
              <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
                Cancel
              </button>
              <button
                type="submit"
                className="primary-btn"
                disabled={doctorAvailability.isOnLeave || !doctorAvailability.isWorkingDay}
              >
                Confirm &amp; Save Appointment
              </button>
            </div>
          </form>
        ) : null}
      </Modal>

      {/* Complete Patient Profile Modal (Tabbed) */}
      <Modal
        isOpen={modalMode === 'view' && Boolean(activePatient) && Boolean(patientProfileData)}
        onClose={() => setModalMode(null)}
        title={activePatient?.name || 'Patient Profile'}
        subtitle={`${activePatient?.id} · ${activePatient?.condition} · Assigned: ${activePatient?.doctor}`}
        size="lg"
      >
        {activePatient && patientProfileData ? (
          <>
            <div className="hms-profile-tabs" role="tablist" aria-label="Patient profile sections">
              {profileTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={profileTab === t.id}
                  className={`hms-profile-tab ${profileTab === t.id ? 'active' : ''}`}
                  onClick={() => setProfileTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {profileTab === 'personal' ? (
              <div className="hms-detail-grid">
                <div className="hms-detail-item"><span>Patient ID</span><strong>{activePatient.id}</strong></div>
                <div className="hms-detail-item"><span>Age / Gender</span><strong>{activePatient.age} / {activePatient.gender}</strong></div>
                <div className="hms-detail-item"><span>Blood Group</span><strong>{activePatient.blood}</strong></div>
                <div className="hms-detail-item"><span>Status</span><strong>{activePatient.status}</strong></div>
                <div className="hms-detail-item"><span>Assigned Doctor</span><strong>{activePatient.doctor}</strong></div>
                <div className="hms-detail-item"><span>Admission Date</span><strong>{activePatient.admitted}</strong></div>
                <div className="hms-detail-item"><span>Email</span><strong>{activePatient.email || '—'}</strong></div>
                <div className="hms-detail-item"><span>Phone</span><strong>{activePatient.phone || '—'}</strong></div>
                <div className="hms-detail-item full-width"><span>Medical Condition</span><strong>{activePatient.condition}</strong></div>
                <div className="hms-detail-item full-width"><span>Address</span><strong>{activePatient.address || '—'}</strong></div>
              </div>
            ) : null}

            {profileTab === 'medical' && permissions.canViewMedicalNotes ? (
              <>
                <h4 className="hms-section-subtitle" style={{ marginTop: 0 }}>Medical History &amp; Consultation Notes</h4>
                <div className="hms-inline-list">
                  {patientProfileData.history.length > 0 ? (
                    patientProfileData.history.map((h) => (
                      <div key={h.id} className="hms-inline-row">
                        <div>
                          <strong>{h.diagnosis}</strong> · {h.doctor}
                          <div style={{ color: '#718381', fontSize: '0.74rem' }}>{h.notes}</div>
                        </div>
                        <span>{h.date}</span>
                      </div>
                    ))
                  ) : (
                    <div className="hms-inline-row">No medical history entries recorded yet.</div>
                  )}
                </div>

                {permissions.canEditMedicalNotes ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!noteForm.diagnosis.trim()) return;
                      addMedicalHistory({
                        patient: activePatient.name,
                        date: 'Sep 11, 2026',
                        doctor: currentUser.name,
                        diagnosis: noteForm.diagnosis.trim(),
                        notes: noteForm.notes.trim(),
                      });
                      setNoteForm({ diagnosis: '', notes: '' });
                    }}
                    style={{ marginTop: '10px' }}
                  >
                    <div className="hms-form-grid">
                      <div className="hms-form-field">
                        <label htmlFor="mh-diag">Add Diagnosis / Note</label>
                        <input
                          id="mh-diag"
                          type="text"
                          placeholder="Diagnosis or clinical impression"
                          value={noteForm.diagnosis}
                          onChange={(e) => setNoteForm((p) => ({ ...p, diagnosis: e.target.value }))}
                        />
                      </div>
                      <div className="hms-form-field">
                        <label htmlFor="mh-notes">Consultation Notes</label>
                        <input
                          id="mh-notes"
                          type="text"
                          placeholder="Instructions and observations"
                          value={noteForm.notes}
                          onChange={(e) => setNoteForm((p) => ({ ...p, notes: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div style={{ marginTop: '8px' }}>
                      <button type="submit" className="primary-sm">Add Consultation Note</button>
                    </div>
                  </form>
                ) : null}

                <h4 className="hms-section-subtitle">Vital Records</h4>
                <div className="hms-inline-list">
                  {patientProfileData.vitals.length > 0 ? (
                    patientProfileData.vitals.map((v) => (
                      <div key={v.id} className="hms-inline-row">
                        <span>BP: <strong>{v.bp}</strong> · HR: <strong>{v.hr}</strong> · Temp: <strong>{v.temp}</strong> · SpO2: <strong>{v.spo2}</strong></span>
                        <span>{v.recordedAt}</span>
                      </div>
                    ))
                  ) : (
                    <div className="hms-inline-row">No vital records yet.</div>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!vitalForm.bp.trim()) return;
                    addVitalRecord({
                      patient: activePatient.name,
                      recordedAt: 'Sep 11, 2026',
                      bp: vitalForm.bp.trim(),
                      hr: vitalForm.hr.trim() || '78 bpm',
                      temp: vitalForm.temp.trim() || '98.6 °F',
                      spo2: vitalForm.spo2.trim() || '98%',
                    });
                    setVitalForm({ bp: '', hr: '', temp: '', spo2: '' });
                  }}
                  style={{ marginTop: '8px' }}
                >
                  <div className="hms-form-grid">
                    <div className="hms-form-field">
                      <input type="text" placeholder="BP (e.g. 120/80)" value={vitalForm.bp} onChange={(e) => setVitalForm((p) => ({ ...p, bp: e.target.value }))} />
                    </div>
                    <div className="hms-form-field">
                      <input type="text" placeholder="Heart Rate / SpO2" value={vitalForm.hr} onChange={(e) => setVitalForm((p) => ({ ...p, hr: e.target.value }))} />
                    </div>
                  </div>
                  <div style={{ marginTop: '6px' }}>
                    <button type="submit" className="secondary-btn">Record Vitals</button>
                  </div>
                </form>
              </>
            ) : null}

            {profileTab === 'appointments' ? (
              <>
                <div className="hms-inline-list">
                  {patientProfileData.appointments.length > 0 ? (
                    patientProfileData.appointments.map((a) => (
                      <div key={a.id} className="hms-inline-row">
                        <div>
                          <strong>{a.id}</strong> · {a.type} ({a.department || 'General'}) with {a.doctor}
                          <div style={{ color: '#718381', fontSize: '0.72rem' }}>{a.reason}</div>
                        </div>
                        <span>{a.date} {a.time} ({a.status})</span>
                      </div>
                    ))
                  ) : (
                    <div className="hms-inline-row">No appointments found for {activePatient.name}.</div>
                  )}
                </div>
                {permissions.canScheduleAppointments ? (
                  <div style={{ marginTop: '10px' }}>
                    <button type="button" className="primary-sm" onClick={() => openScheduleModal(activePatient)}>
                      + Schedule Appointment
                    </button>
                  </div>
                ) : null}
              </>
            ) : null}

            {profileTab === 'admissions' ? (
              <div className="hms-inline-list">
                {patientProfileData.admissions.length > 0 ? (
                  patientProfileData.admissions.map((adm) => (
                    <div key={adm.id} className="hms-inline-row">
                      <div>
                        <strong>{adm.id}</strong> · {adm.admissionCategory || adm.ward} (Room {adm.room}, Bed {adm.bed})
                        <div style={{ color: '#718381', fontSize: '0.72rem' }}>
                          Diagnosis: {adm.condition} · Doctor: {adm.doctor}
                          {adm.dischargeDate ? ` · Discharged: ${adm.dischargeDate}` : ''}
                        </div>
                      </div>
                      <span>{adm.admitted} · {adm.days}d ({adm.status})</span>
                    </div>
                  ))
                ) : (
                  <div className="hms-inline-row">No admission or discharge history for {activePatient.name}.</div>
                )}
              </div>
            ) : null}

            {profileTab === 'labs' ? (
              <>
                <div className="hms-inline-list">
                  {patientProfileData.labs.length > 0 ? (
                    patientProfileData.labs.map((lab) => (
                      <div key={lab.id} className="hms-inline-row">
                        <div>
                          <strong>{lab.id}</strong> · {lab.test} ({lab.category})
                          <div style={{ color: '#718381', fontSize: '0.72rem' }}>
                            Ordered by {lab.orderedBy} · Result: {lab.result}
                            {lab.reportFile ? ` · Report: ${lab.reportFile}` : ''}
                          </div>
                        </div>
                        <span>{lab.date} ({lab.status})</span>
                      </div>
                    ))
                  ) : (
                    <div className="hms-inline-row">No laboratory reports for {activePatient.name}.</div>
                  )}
                </div>
                {permissions.canRequestLab ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!labForm.test.trim()) return;
                      addLabRequest({
                        patient: activePatient.name,
                        orderedBy: currentUser.name,
                        test: labForm.test.trim(),
                        category: labForm.category,
                        priority: labForm.priority,
                        date: 'Sep 11, 2026',
                        sampleDate: 'Sep 11, 2026',
                        status: 'Pending',
                      });
                      setLabForm({ test: '', category: 'Biochemistry', priority: 'Routine' });
                    }}
                    style={{ marginTop: '10px' }}
                  >
                    <div className="hms-form-grid">
                      <div className="hms-form-field">
                        <input
                          type="text"
                          placeholder="Request new lab test (e.g. Complete Blood Count)"
                          value={labForm.test}
                          onChange={(e) => setLabForm((p) => ({ ...p, test: e.target.value }))}
                        />
                      </div>
                      <div className="hms-form-field">
                        <select value={labForm.priority} onChange={(e) => setLabForm((p) => ({ ...p, priority: e.target.value }))}>
                          <option value="Routine">Routine</option>
                          <option value="Urgent">Urgent</option>
                          <option value="STAT">STAT</option>
                        </select>
                      </div>
                    </div>
                    <div style={{ marginTop: '6px' }}>
                      <button type="submit" className="primary-sm">Request Lab Test</button>
                    </div>
                  </form>
                ) : null}
              </>
            ) : null}

            {profileTab === 'prescriptions' && permissions.canViewMedicalNotes ? (
              <>
                <div className="hms-inline-list">
                  {patientProfileData.prescriptions.length > 0 ? (
                    patientProfileData.prescriptions.map((rx) => (
                      <div key={rx.id} className="hms-inline-row">
                        <div>
                          <strong>{rx.medicine}</strong> · {rx.dosage} ({rx.duration})
                          <div style={{ color: '#718381', fontSize: '0.72rem' }}>Prescribed by {rx.doctor}</div>
                        </div>
                        <span>{rx.date}</span>
                      </div>
                    ))
                  ) : (
                    <div className="hms-inline-row">No prescriptions recorded for {activePatient.name}.</div>
                  )}
                </div>

                {permissions.canPrescribe ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      addPrescription({
                        patient: activePatient.name,
                        doctor: currentUser.name,
                        medicine: rxForm.medicine,
                        dosage: rxForm.dosage,
                        duration: rxForm.duration,
                        date: 'Sep 11, 2026',
                      });
                    }}
                    style={{ marginTop: '10px' }}
                  >
                    <div className="hms-form-grid">
                      <div className="hms-form-field">
                        <label htmlFor="rx-med">Medicine</label>
                        <select id="rx-med" value={rxForm.medicine} onChange={(e) => setRxForm((p) => ({ ...p, medicine: e.target.value }))}>
                          {pharmacy.map((m) => (
                            <option key={m.id} value={m.name}>{m.name} ({m.stock} in stock)</option>
                          ))}
                        </select>
                      </div>
                      <div className="hms-form-field">
                        <label htmlFor="rx-dose">Dosage</label>
                        <input id="rx-dose" type="text" value={rxForm.dosage} onChange={(e) => setRxForm((p) => ({ ...p, dosage: e.target.value }))} />
                      </div>
                    </div>
                    <div style={{ marginTop: '8px' }}>
                      <button type="submit" className="primary-sm">Add Prescription</button>
                    </div>
                  </form>
                ) : null}
              </>
            ) : null}

            {profileTab === 'billing' && permissions.canAccessBilling ? (
              <div className="hms-inline-list">
                {patientProfileData.invoices.length > 0 ? (
                  patientProfileData.invoices.map((inv) => (
                    <div key={inv.invoice} className="hms-inline-row">
                      <div>
                        <strong>{inv.invoice}</strong> · {inv.service}
                        <div style={{ color: '#718381', fontSize: '0.72rem' }}>
                          Paid: {formatINR(inv.insurance)} · Balance: {formatINR(inv.balance)}
                        </div>
                      </div>
                      <span>{formatINR(inv.total)} ({inv.status})</span>
                    </div>
                  ))
                ) : (
                  <div className="hms-inline-row">No billing invoices for {activePatient.name}.</div>
                )}
              </div>
            ) : null}

            {profileTab === 'documents' ? (
              <>
                <div className="hms-inline-list">
                  {patientProfileData.documents.length > 0 ? (
                    patientProfileData.documents.map((doc) => (
                      <div key={doc.id} className="hms-inline-row">
                        <div>
                          <strong>{doc.name}</strong>
                          <div style={{ color: '#718381', fontSize: '0.72rem' }}>{doc.category} · {doc.size}</div>
                        </div>
                        <span>{doc.uploadedAt}</span>
                      </div>
                    ))
                  ) : (
                    <div className="hms-inline-row">No medical documents uploaded yet.</div>
                  )}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!docUpload.name.trim()) return;
                    addPatientDocument({
                      patient: activePatient.name,
                      name: docUpload.name.trim(),
                      category: docUpload.category,
                      uploadedAt: 'Sep 11, 2026',
                      size: docUpload.size,
                    });
                    setDocUpload({ name: '', category: 'Medical Report', size: '120 KB' });
                  }}
                  style={{ marginTop: '10px' }}
                >
                  <div className="hms-form-grid">
                    <div className="hms-form-field">
                      <label htmlFor="pt-doc-file">Attach Medical Document</label>
                      <input
                        id="pt-doc-file"
                        type="file"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setDocUpload((p) => ({
                              ...p,
                              name: file.name,
                              size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                            }));
                          }
                        }}
                      />
                    </div>
                    <div className="hms-form-field">
                      <label htmlFor="pt-doc-name">Document Name</label>
                      <input
                        id="pt-doc-name"
                        type="text"
                        placeholder="e.g. discharge-summary.pdf"
                        value={docUpload.name}
                        onChange={(e) => setDocUpload((p) => ({ ...p, name: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div style={{ marginTop: '8px' }}>
                    <button type="submit" className="primary-sm">Save Document</button>
                  </div>
                </form>
              </>
            ) : null}

            <div className="hms-form-actions">
              {permissions.canScheduleAppointments ? (
                <button type="button" className="secondary-btn" onClick={() => openScheduleModal(activePatient)}>
                  Assign Doctor / Schedule
                </button>
              ) : null}
              {permissions.canManagePatients ? (
                <button type="button" className="secondary-btn" onClick={() => openEditModal(activePatient)}>
                  Edit Patient
                </button>
              ) : null}
              <button type="button" className="primary-sm" onClick={() => setModalMode(null)}>
                Close
              </button>
            </div>
          </>
        ) : null}
      </Modal>

      <Modal
        isOpen={modalMode === 'delete' && Boolean(activePatient)}
        onClose={() => setModalMode(null)}
        title="Delete Patient Record"
        subtitle="Confirm permanent removal"
        size="sm"
      >
        <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: '#193D3B' }}>
          Delete <strong>{activePatient?.name}</strong> ({activePatient?.id})?
        </p>
        <div className="hms-form-actions">
          <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="danger-sm"
            onClick={() => {
              deletePatient(activePatient.id);
              setModalMode(null);
            }}
          >
            Delete Patient
          </button>
        </div>
      </Modal>
    </>
  );
}

export default PatientsPage;
