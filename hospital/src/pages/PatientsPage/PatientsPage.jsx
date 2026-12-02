import { useEffect, useMemo, useState } from 'react';
import { FiEye, FiEdit2, FiTrash2, FiSearch } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import Modal from '../../components/Modal/Modal';
import { useHospital } from '../../context/HospitalContext';
import { formatINR } from '../../utils/currency';
import { formatDisplayDate, nextSequentialId, toInputDate } from '../../utils/formatters';
import './PatientsPage.css';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function PatientsPage() {
  const {
    patients,
    doctors,
    appointments,
    admissions,
    invoices,
    labRequests,
    permissions,
    settings,
    focusedRecord,
    setFocusedRecord,
    addPatient,
    updatePatient,
    deletePatient,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | 'view' | 'delete'
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [formError, setFormError] = useState('');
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

  useEffect(() => {
    if (!focusedRecord) return;
    if (focusedRecord.action === 'new') {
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

  const openViewModal = (patient) => {
    setSelectedPatient(patient);
    setModalMode('view');
  };

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.condition.toLowerCase().includes(q) ||
        p.doctor.toLowerCase().includes(q) ||
        String(p.email || '').toLowerCase().includes(q) ||
        String(p.phone || '').toLowerCase().includes(q)
      );
    });
  }, [patients, search, statusFilter]);

  const handleSave = (e) => {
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

    if (modalMode === 'edit' && selectedPatient) {
      updatePatient(selectedPatient.id, payload);
    } else {
      addPatient(payload);
    }
    setModalMode(null);
  };

  const linkedRecords = useMemo(() => {
    if (!selectedPatient || modalMode !== 'view') return null;
    const name = selectedPatient.name;
    return {
      appointments: appointments.filter((a) => a.patient === name),
      admissions: admissions.filter((a) => a.patient === name),
      invoices: invoices.filter((i) => i.patient === name),
      labs: labRequests.filter((l) => l.patient === name),
    };
  }, [selectedPatient, modalMode, appointments, admissions, invoices, labRequests]);

  return (
    <>
      <TopBar title="Patients" subtitle={`${patients.length} total patients registered`} />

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
        <button type="button" className="primary-btn" onClick={openAddModal}>
          + Add Patient
        </button>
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
                        <div className="patient-name inline-name">{p.name}</div>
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
                      title="View patient details"
                      aria-label={`View ${p.name}`}
                      onClick={() => openViewModal(p)}
                    >
                      <FiEye />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Edit patient"
                      aria-label={`Edit ${p.name}`}
                      onClick={() => openEditModal(p)}
                    >
                      <FiEdit2 />
                    </button>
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
                  No patients match your current search or filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={modalMode === 'add' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? `Edit Patient — ${selectedPatient?.name}` : 'Add Patient'}
        subtitle="Enter patient registration and clinical assignment details"
        size="lg"
      >
        <form onSubmit={handleSave}>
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
                placeholder="e.g. 42"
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
                placeholder="patient@example.com"
                value={formData.email}
                onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="pt-phone">Phone Number</label>
              <input
                id="pt-phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={formData.phone}
                onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="pt-condition">Medical Condition *</label>
              <input
                id="pt-condition"
                type="text"
                placeholder="e.g. Hypertension"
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
                  <option key={doc.id || doc.name} value={doc.name}>{doc.name}</option>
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
                placeholder="Street, City, PIN"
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
            <button type="submit" className="primary-btn">
              Save Patient
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={modalMode === 'view' && Boolean(selectedPatient)}
        onClose={() => setModalMode(null)}
        title={selectedPatient?.name || 'Patient Profile'}
        subtitle={`${selectedPatient?.id} · ${selectedPatient?.condition}`}
        size="lg"
      >
        {selectedPatient ? (
          <>
            <div className="hms-detail-grid">
              <div className="hms-detail-item"><span>Age / Gender</span><strong>{selectedPatient.age} / {selectedPatient.gender}</strong></div>
              <div className="hms-detail-item"><span>Blood Group</span><strong>{selectedPatient.blood}</strong></div>
              <div className="hms-detail-item"><span>Email</span><strong>{selectedPatient.email || '—'}</strong></div>
              <div className="hms-detail-item"><span>Phone</span><strong>{selectedPatient.phone || '—'}</strong></div>
              <div className="hms-detail-item"><span>Assigned Doctor</span><strong>{selectedPatient.doctor}</strong></div>
              <div className="hms-detail-item"><span>Admission Date</span><strong>{selectedPatient.admitted}</strong></div>
              <div className="hms-detail-item"><span>Status</span><strong>{selectedPatient.status}</strong></div>
              <div className="hms-detail-item"><span>Address</span><strong>{selectedPatient.address || '—'}</strong></div>
            </div>

            {linkedRecords ? (
              <>
                <h4 className="hms-section-subtitle">
                  Linked Records ({linkedRecords.appointments.length} Appointments · {linkedRecords.invoices.length} Invoices · {linkedRecords.labs.length} Lab Tests)
                </h4>
                <div className="hms-inline-list">
                  {linkedRecords.appointments.map((a) => (
                    <div key={a.id} className="hms-inline-row">
                      <span><strong>{a.id}</strong> · {a.type} with {a.doctor}</span>
                      <span>{a.date} {a.time} ({a.status})</span>
                    </div>
                  ))}
                  {linkedRecords.invoices.map((inv) => (
                    <div key={inv.invoice} className="hms-inline-row">
                      <span><strong>{inv.invoice}</strong> · {inv.service}</span>
                      <span>{formatINR(inv.total)} ({inv.status})</span>
                    </div>
                  ))}
                  {linkedRecords.labs.map((lab) => (
                    <div key={lab.id} className="hms-inline-row">
                      <span><strong>{lab.id}</strong> · {lab.test}</span>
                      <span>{lab.status} ({lab.result})</span>
                    </div>
                  ))}
                  {linkedRecords.appointments.length === 0 &&
                  linkedRecords.invoices.length === 0 &&
                  linkedRecords.labs.length === 0 ? (
                    <div className="hms-inline-row">No linked clinical records yet.</div>
                  ) : null}
                </div>
              </>
            ) : null}

            <div className="hms-form-actions">
              <button type="button" className="secondary-btn" onClick={() => openEditModal(selectedPatient)}>
                Edit Patient
              </button>
              <button type="button" className="primary-sm" onClick={() => setModalMode(null)}>
                Close
              </button>
            </div>
          </>
        ) : null}
      </Modal>

      <Modal
        isOpen={modalMode === 'delete' && Boolean(selectedPatient)}
        onClose={() => setModalMode(null)}
        title="Delete Patient Record"
        subtitle="This action removes the patient from the directory"
        size="sm"
      >
        <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: '#193D3B' }}>
          Are you sure you want to delete <strong>{selectedPatient?.name}</strong> ({selectedPatient?.id})?
        </p>
        <div className="hms-form-actions">
          <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="danger-sm"
            onClick={() => {
              deletePatient(selectedPatient.id);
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
