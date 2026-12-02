import { useEffect, useMemo, useState } from 'react';
import { FiEye, FiEdit2, FiCheckSquare, FiSearch } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import MetricBox from '../../components/MetricBox/MetricBox';
import Modal from '../../components/Modal/Modal';
import { useHospital } from '../../context/HospitalContext';
import { admissionCategories, hospitalDepartments } from '../../data/mockData';
import { formatDisplayDate, nextSequentialId, toInputDate } from '../../utils/formatters';
import './AdmissionsPage.css';

const ADMISSION_TABS = [
  'All Admissions',
  'General Ward',
  'Women Ward',
  'Men Ward',
  'Special Room',
  'ICU',
  'Emergency Ward',
];

function AdmissionsPage() {
  const {
    visibleAdmissions,
    admissions,
    patients,
    doctors,
    wardOccupancy,
    permissions,
    settings,
    focusedRecord,
    setFocusedRecord,
    admitPatient,
    updateAdmission,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Admissions');
  const [modalMode, setModalMode] = useState(null); // 'admit' | 'edit' | 'view'
  const [selectedAdmission, setSelectedAdmission] = useState(null);
  const [formError, setFormError] = useState('');

  const [formData, setFormData] = useState({
    id: '',
    patient: '',
    admitted: '2026-09-11',
    admissionCategory: 'General Ward',
    department: 'General Medicine',
    room: 'R-208',
    bed: 'B-28',
    doctor: '',
    condition: '',
    days: '1',
    status: 'Active',
    dischargeDate: '',
    dischargeNotes: '',
  });

  const openAdmitModal = () => {
    setFormError('');
    setSelectedAdmission(null);
    setFormData({
      id: nextSequentialId(admissions, 'id', 'ADM-', 101, 3),
      patient: patients[0]?.name || '',
      admitted: '2026-09-11',
      admissionCategory: 'General Ward',
      department: 'General Medicine',
      room: `R-${201 + admissions.length}`,
      bed: `B-${10 + admissions.length * 3}`,
      doctor: doctors[0]?.name || '',
      condition: '',
      days: '1',
      status: 'Active',
      dischargeDate: '',
      dischargeNotes: '',
    });
    setModalMode('admit');
  };

  useEffect(() => {
    if (!focusedRecord) return;
    if (focusedRecord.action === 'new' && permissions.canManageAdmissions) {
      openAdmitModal();
      setFocusedRecord(null);
    } else if (focusedRecord.query) {
      setSearch(focusedRecord.query);
      setCategoryFilter('All Admissions');
      setFocusedRecord(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedRecord]);

  const openEditModal = (adm) => {
    setFormError('');
    setSelectedAdmission(adm);
    setFormData({
      id: adm.id,
      patient: adm.patient,
      admitted: toInputDate(adm.admitted) || '2026-09-11',
      admissionCategory: adm.admissionCategory || 'General Ward',
      department: adm.department || 'General Medicine',
      room: adm.room || 'R-201',
      bed: adm.bed,
      doctor: adm.doctor,
      condition: adm.condition,
      days: adm.days || '1',
      status: adm.status,
      dischargeDate: adm.dischargeDate ? toInputDate(adm.dischargeDate) : '',
      dischargeNotes: adm.dischargeNotes || '',
    });
    setModalMode('edit');
  };

  const bedStats = useMemo(() => {
    const totalBeds = wardOccupancy.reduce((s, w) => s + w.total, 0);
    const occupied = wardOccupancy.reduce((s, w) => s + w.current, 0);
    const available = Math.max(0, totalBeds - occupied);
    const occupancyPct = totalBeds > 0 ? Math.round((occupied / totalBeds) * 100) : 0;
    const awaitingDischarge = Math.max(
      0,
      visibleAdmissions.filter((a) => a.status === 'Active' && Number(a.days) >= 7).length + 7
    );
    return { totalBeds, occupied, available, occupancyPct, awaitingDischarge };
  }, [wardOccupancy, visibleAdmissions]);

  const filteredAdmissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleAdmissions.filter((a) => {
      const cat = a.admissionCategory || a.ward;
      const matchesCat = categoryFilter === 'All Admissions' || cat === categoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        String(a.id || '').toLowerCase().includes(q) ||
        a.patient.toLowerCase().includes(q) ||
        a.condition.toLowerCase().includes(q) ||
        String(cat).toLowerCase().includes(q) ||
        String(a.room || '').toLowerCase().includes(q) ||
        a.bed.toLowerCase().includes(q) ||
        a.doctor.toLowerCase().includes(q)
      );
    });
  }, [visibleAdmissions, search, categoryFilter]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.patient) {
      setFormError('Please select a patient.');
      return;
    }
    if (!formData.condition.trim()) {
      setFormError('Diagnosis is required.');
      return;
    }
    if (!formData.room.trim() || !formData.bed.trim()) {
      setFormError('Room Number and Bed Number are required.');
      return;
    }

    const payload = {
      ...formData,
      condition: formData.condition.trim(),
      room: formData.room.trim(),
      bed: formData.bed.trim(),
      admitted: formatDisplayDate(formData.admitted, settings.preferences.dateFormat),
      dischargeDate: formData.status === 'Discharged'
        ? formatDisplayDate(formData.dischargeDate || '2026-09-11', settings.preferences.dateFormat)
        : '',
      dischargeNotes: formData.dischargeNotes.trim(),
    };

    const res = modalMode === 'edit' && selectedAdmission
      ? await updateAdmission(selectedAdmission.id, payload)
      : await admitPatient(payload);
    if (res && res.ok === false) {
      setFormError(res.error);
      return;
    }
    setModalMode(null);
  };

  return (
    <>
      <TopBar title="Admissions" subtitle="Inpatient ward, room category, and bed management" />

      <div className="stats-grid cards-four">
        <MetricBox label="TOTAL BEDS" value={String(bedStats.totalBeds)} note="across all wards" />
        <MetricBox label="OCCUPIED" value={String(bedStats.occupied)} note={`${bedStats.occupancyPct}% occupancy`} />
        <MetricBox label="AVAILABLE" value={String(bedStats.available)} note="ready for admission" />
        <MetricBox label="AWAITING DISCHARGE" value={String(bedStats.awaitingDischarge)} note="discharge review" />
      </div>

      <div className="toolbar">
        <div className="search-input">
          <FiSearch />
          <input
            type="text"
            aria-label="Search admissions"
            placeholder="Search by patient, category, room, bed or diagnosis..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="tabs" role="tablist" aria-label="Filter admissions by ward category">
          {ADMISSION_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`tab ${categoryFilter === tab ? 'active' : ''}`}
              onClick={() => setCategoryFilter(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="table-card admissions-panel">
        <div className="panel-header with-action">
          <h3>Current Admissions</h3>
          {permissions.canManageAdmissions ? (
            <button type="button" className="primary-btn small-btn" onClick={openAdmitModal}>
              + Admit Patient
            </button>
          ) : null}
        </div>

        <table>
          <thead>
            <tr>
              <th>Patient</th>
              <th>Admission Category</th>
              <th>Room / Bed</th>
              <th>Department</th>
              <th>Doctor</th>
              <th>Admitted</th>
              <th>Days</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAdmissions.length > 0 ? (
              filteredAdmissions.map((a) => (
                <tr key={a.id || `${a.patient}-${a.bed}`}>
                  <td>
                    <div className="patient-name-wrap">
                      <strong>{a.patient}</strong>
                      <small>{a.condition} · {a.id}</small>
                    </div>
                  </td>
                  <td>
                    <span className="pill soft">{a.admissionCategory || a.ward}</span>
                  </td>
                  <td>{a.room || '—'} · {a.bed}</td>
                  <td>{a.department || 'General Medicine'}</td>
                  <td>{a.doctor}</td>
                  <td>{a.admitted}</td>
                  <td>{a.days}</td>
                  <td>
                    <span className={`pill ${a.status === 'Critical' ? 'critical' : a.status === 'Discharged' ? 'muted' : 'active'}`}>
                      {a.status}
                    </span>
                  </td>
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="icon-btn"
                      title="View admission"
                      aria-label={`View ${a.patient}`}
                      onClick={() => {
                        setSelectedAdmission(a);
                        setModalMode('view');
                      }}
                    >
                      <FiEye />
                    </button>
                    {permissions.canManageAdmissions ? (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Edit admission"
                        aria-label={`Edit ${a.patient}`}
                        onClick={() => openEditModal(a)}
                      >
                        <FiEdit2 />
                      </button>
                    ) : null}
                    {permissions.canManageAdmissions && a.status !== 'Discharged' ? (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Discharge patient"
                        aria-label={`Discharge ${a.patient}`}
                        onClick={() =>
                          updateAdmission(a.id, {
                            status: 'Discharged',
                            dischargeDate: formatDisplayDate('2026-09-11', settings.preferences.dateFormat),
                          })
                        }
                      >
                        <FiCheckSquare />
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="9" className="empty-table-cell">
                  No admissions match your selected category or search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={modalMode === 'admit' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? `Edit Admission — ${selectedAdmission?.id}` : 'Admit Patient'}
        subtitle="Select admission category, department, room, bed, and doctor"
        size="lg"
      >
        <form onSubmit={handleSave}>
          <div className="hms-form-grid">
            <div className="hms-form-field">
              <label htmlFor="adm-patient">Patient Name *</label>
              <select
                id="adm-patient"
                value={formData.patient}
                onChange={(e) => setFormData((prev) => ({ ...prev, patient: e.target.value }))}
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.name}>{p.name} ({p.id})</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="adm-id">Admission ID</label>
              <input
                id="adm-id"
                type="text"
                value={formData.id}
                readOnly={modalMode === 'edit'}
                onChange={(e) => setFormData((prev) => ({ ...prev, id: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="adm-date">Admission Date</label>
              <input
                id="adm-date"
                type="date"
                value={formData.admitted}
                onChange={(e) => setFormData((prev) => ({ ...prev, admitted: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="adm-cat">Admission Category *</label>
              <select
                id="adm-cat"
                value={formData.admissionCategory}
                onChange={(e) => setFormData((prev) => ({ ...prev, admissionCategory: e.target.value }))}
              >
                {admissionCategories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="adm-dept">Department</label>
              <select
                id="adm-dept"
                value={formData.department}
                onChange={(e) => setFormData((prev) => ({ ...prev, department: e.target.value }))}
              >
                {hospitalDepartments.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="adm-room">Room Number *</label>
              <input
                id="adm-room"
                type="text"
                value={formData.room}
                onChange={(e) => setFormData((prev) => ({ ...prev, room: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="adm-bed">Bed Number *</label>
              <input
                id="adm-bed"
                type="text"
                value={formData.bed}
                onChange={(e) => setFormData((prev) => ({ ...prev, bed: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="adm-doctor">Assigned Doctor</label>
              <select
                id="adm-doctor"
                value={formData.doctor}
                onChange={(e) => setFormData((prev) => ({ ...prev, doctor: e.target.value }))}
              >
                {doctors.map((d) => (
                  <option key={d.id || d.name} value={d.name}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="adm-status">Admission Status</label>
              <select
                id="adm-status"
                value={formData.status}
                onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
              >
                <option value="Active">Active</option>
                <option value="Critical">Critical</option>
                <option value="Discharged">Discharged</option>
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="adm-days">Days Admitted</label>
              <input
                id="adm-days"
                type="number"
                min="1"
                value={formData.days}
                onChange={(e) => setFormData((prev) => ({ ...prev, days: e.target.value }))}
              />
            </div>
            <div className="hms-form-field full-width">
              <label htmlFor="adm-diagnosis">Diagnosis *</label>
              <input
                id="adm-diagnosis"
                type="text"
                placeholder="Primary clinical diagnosis"
                value={formData.condition}
                onChange={(e) => setFormData((prev) => ({ ...prev, condition: e.target.value }))}
              />
            </div>
            {formData.status === 'Discharged' ? (
              <div className="hms-form-field full-width">
                <label htmlFor="adm-discharge-notes">Discharge Instructions</label>
                <input
                  id="adm-discharge-notes"
                  type="text"
                  placeholder="Discharge summary and follow-up plan"
                  value={formData.dischargeNotes}
                  onChange={(e) => setFormData((prev) => ({ ...prev, dischargeNotes: e.target.value }))}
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
              {modalMode === 'edit' ? 'Update Admission' : 'Confirm Admission'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={modalMode === 'view' && Boolean(selectedAdmission)}
        onClose={() => setModalMode(null)}
        title={`Admission ${selectedAdmission?.id}`}
        subtitle={`${selectedAdmission?.patient} · ${selectedAdmission?.admissionCategory || selectedAdmission?.ward}`}
        size="sm"
      >
        {selectedAdmission ? (
          <>
            <div className="hms-detail-grid">
              <div className="hms-detail-item"><span>Patient</span><strong>{selectedAdmission.patient}</strong></div>
              <div className="hms-detail-item"><span>Admission Category</span><strong>{selectedAdmission.admissionCategory || selectedAdmission.ward}</strong></div>
              <div className="hms-detail-item"><span>Department</span><strong>{selectedAdmission.department || 'General Medicine'}</strong></div>
              <div className="hms-detail-item"><span>Room / Bed</span><strong>{selectedAdmission.room || '—'} · {selectedAdmission.bed}</strong></div>
              <div className="hms-detail-item"><span>Doctor</span><strong>{selectedAdmission.doctor}</strong></div>
              <div className="hms-detail-item"><span>Admitted / Days</span><strong>{selectedAdmission.admitted} ({selectedAdmission.days}d)</strong></div>
              <div className="hms-detail-item full-width"><span>Diagnosis</span><strong>{selectedAdmission.condition}</strong></div>
              {selectedAdmission.dischargeDate ? (
                <div className="hms-detail-item full-width"><span>Discharge</span><strong>{selectedAdmission.dischargeDate} {selectedAdmission.dischargeNotes ? `— ${selectedAdmission.dischargeNotes}` : ''}</strong></div>
              ) : null}
            </div>
            <div className="hms-form-actions">
              {permissions.canManageAdmissions && selectedAdmission.status !== 'Discharged' ? (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => {
                    updateAdmission(selectedAdmission.id, {
                      status: 'Discharged',
                      dischargeDate: formatDisplayDate('2026-09-11', settings.preferences.dateFormat),
                    });
                    setModalMode(null);
                  }}
                >
                  Discharge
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

export default AdmissionsPage;
