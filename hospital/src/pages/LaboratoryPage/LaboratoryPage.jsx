import { useEffect, useMemo, useState } from 'react';
import { FiEye, FiEdit2, FiSearch } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import MetricBox from '../../components/MetricBox/MetricBox';
import Modal from '../../components/Modal/Modal';
import { useHospital } from '../../context/HospitalContext';
import { formatDisplayDate, nextSequentialId, toInputDate } from '../../utils/formatters';
import './LaboratoryPage.css';

const TEST_CATEGORIES = ['Biochemistry', 'Hematology', 'Radiology', 'Cardiology', 'Microbiology', 'Pathology'];

function LaboratoryPage() {
  const {
    labRequests,
    patients,
    doctors,
    settings,
    focusedRecord,
    setFocusedRecord,
    addLabRequest,
    updateLabRequest,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalMode, setModalMode] = useState(null); // 'new' | 'edit' | 'view'
  const [selectedLab, setSelectedLab] = useState(null);
  const [formError, setFormError] = useState('');

  const [formData, setFormData] = useState({
    id: '',
    patient: '',
    orderedBy: '',
    test: '',
    category: 'Biochemistry',
    date: '2026-09-11',
    sampleDate: '2026-09-11',
    priority: 'Routine',
    status: 'Pending',
    result: '-',
    notes: '',
  });

  const openNewModal = () => {
    setFormError('');
    setSelectedLab(null);
    setFormData({
      id: nextSequentialId(labRequests, 'id', 'LAB-', 501, 3),
      patient: patients[0]?.name || '',
      orderedBy: doctors[0]?.name || '',
      test: '',
      category: 'Biochemistry',
      date: '2026-09-11',
      sampleDate: '2026-09-11',
      priority: 'Routine',
      status: 'Pending',
      result: '-',
      notes: '',
    });
    setModalMode('new');
  };

  useEffect(() => {
    if (!focusedRecord) return;
    if (focusedRecord.action === 'new') {
      openNewModal();
      setFocusedRecord(null);
    } else if (focusedRecord.query) {
      setSearch(focusedRecord.query);
      setStatusFilter('All');
      setFocusedRecord(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedRecord]);

  const openEditModal = (row) => {
    setFormError('');
    setSelectedLab(row);
    setFormData({
      id: row.id,
      patient: row.patient,
      orderedBy: row.orderedBy,
      test: row.test,
      category: row.category || 'Biochemistry',
      date: toInputDate(row.date) || '2026-09-11',
      sampleDate: toInputDate(row.sampleDate || row.date) || '2026-09-11',
      priority: row.priority || 'Routine',
      status: row.status,
      result: row.result || '-',
      notes: row.notes || '',
    });
    setModalMode('edit');
  };

  const labCounts = useMemo(() => {
    const total = labRequests.length;
    const completed = labRequests.filter((r) => r.status === 'Completed').length;
    const processing = labRequests.filter((r) => r.status === 'Processing').length;
    const pending = labRequests.filter((r) => r.status === 'Pending' || r.status === 'Scheduled').length;
    return { total, completed, processing, pending };
  }, [labRequests]);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return labRequests.filter((row) => {
      const matchesStatus = statusFilter === 'All' || row.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        row.id.toLowerCase().includes(q) ||
        row.patient.toLowerCase().includes(q) ||
        row.test.toLowerCase().includes(q) ||
        row.orderedBy.toLowerCase().includes(q)
      );
    });
  }, [labRequests, search, statusFilter]);

  const handleSave = (e) => {
    e.preventDefault();
    if (!formData.patient) {
      setFormError('Please select a patient.');
      return;
    }
    if (!formData.test.trim()) {
      setFormError('Test Name is required.');
      return;
    }

    const payload = {
      ...formData,
      test: formData.test.trim(),
      date: formatDisplayDate(formData.date, settings.preferences.dateFormat),
      sampleDate: formatDisplayDate(formData.sampleDate, settings.preferences.dateFormat),
      result: formData.result.trim() || '-',
      notes: formData.notes.trim(),
    };

    if (modalMode === 'edit' && selectedLab) {
      updateLabRequest(selectedLab.id, payload);
    } else {
      addLabRequest(payload);
    }
    setModalMode(null);
  };

  return (
    <>
      <TopBar title="Laboratory" subtitle="Diagnostic tests and results" />

      <div className="stats-grid cards-four">
        <MetricBox label="TOTAL REQUESTS" value={String(labCounts.total)} />
        <MetricBox label="COMPLETED" value={String(labCounts.completed)} />
        <MetricBox label="PROCESSING" value={String(labCounts.processing)} />
        <MetricBox label="PENDING / SCHEDULED" value={String(labCounts.pending)} />
      </div>

      <div className="toolbar">
        <div className="search-input">
          <FiSearch />
          <input
            type="text"
            aria-label="Search lab requests"
            placeholder="Search by lab ID, patient, test or doctor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="tabs" role="tablist" aria-label="Filter laboratory tests">
          {['All', 'Completed', 'Processing', 'Pending', 'Scheduled'].map((tab) => (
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

      <div className="table-card lab-panel">
        <div className="panel-header with-action">
          <h3>Lab Requests</h3>
          <button type="button" className="primary-btn small-btn" onClick={openNewModal}>
            + New Request
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th>Lab ID</th>
              <th>Patient</th>
              <th>Test</th>
              <th>Ordered By</th>
              <th>Date</th>
              <th>Status</th>
              <th>Result</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.length > 0 ? (
              filteredRequests.map((row) => (
                <tr key={row.id}>
                  <td>{row.id}</td>
                  <td>{row.patient}</td>
                  <td>
                    <div className="patient-name-wrap">
                      <strong>{row.test}</strong>
                      <small>{row.category} · {row.priority}</small>
                    </div>
                  </td>
                  <td>{row.orderedBy}</td>
                  <td>{row.date}</td>
                  <td>
                    <span
                      className={`pill ${
                        row.status === 'Completed'
                          ? 'active'
                          : row.status === 'Processing'
                            ? 'soft'
                            : row.status === 'Pending'
                              ? 'critical'
                              : 'info'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td>{row.result}</td>
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="icon-btn"
                      title="View lab request"
                      aria-label={`View ${row.id}`}
                      onClick={() => {
                        setSelectedLab(row);
                        setModalMode('view');
                      }}
                    >
                      <FiEye />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Edit / Update status"
                      aria-label={`Edit ${row.id}`}
                      onClick={() => openEditModal(row)}
                    >
                      <FiEdit2 />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="empty-table-cell">
                  No laboratory requests match your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={modalMode === 'new' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? `Update Lab Request — ${selectedLab?.id}` : 'New Laboratory Request'}
        subtitle="Assign diagnostic test, sample collection date, priority, and status"
        size="lg"
      >
        <form onSubmit={handleSave}>
          <div className="hms-form-grid">
            <div className="hms-form-field">
              <label htmlFor="lab-id">Request ID</label>
              <input
                id="lab-id"
                type="text"
                value={formData.id}
                readOnly={modalMode === 'edit'}
                onChange={(e) => setFormData((prev) => ({ ...prev, id: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="lab-patient">Select Patient *</label>
              <select
                id="lab-patient"
                value={formData.patient}
                onChange={(e) => setFormData((prev) => ({ ...prev, patient: e.target.value }))}
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.name}>{p.name} ({p.id})</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="lab-doctor">Assigned Doctor</label>
              <select
                id="lab-doctor"
                value={formData.orderedBy}
                onChange={(e) => setFormData((prev) => ({ ...prev, orderedBy: e.target.value }))}
              >
                {doctors.map((d) => (
                  <option key={d.id || d.name} value={d.name}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="lab-test">Test Name *</label>
              <input
                id="lab-test"
                type="text"
                placeholder="e.g. Thyroid Function Panel"
                value={formData.test}
                onChange={(e) => setFormData((prev) => ({ ...prev, test: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="lab-category">Test Category</label>
              <select
                id="lab-category"
                value={formData.category}
                onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
              >
                {TEST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="lab-priority">Priority</label>
              <select
                id="lab-priority"
                value={formData.priority}
                onChange={(e) => setFormData((prev) => ({ ...prev, priority: e.target.value }))}
              >
                <option value="Routine">Routine</option>
                <option value="Urgent">Urgent</option>
                <option value="STAT">STAT</option>
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="lab-req-date">Request Date</label>
              <input
                id="lab-req-date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="lab-sample-date">Sample Collection Date</label>
              <input
                id="lab-sample-date"
                type="date"
                value={formData.sampleDate}
                onChange={(e) => setFormData((prev) => ({ ...prev, sampleDate: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="lab-status">Test Status</label>
              <select
                id="lab-status"
                value={formData.status}
                onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
              >
                <option value="Pending">Pending</option>
                <option value="Processing">Processing</option>
                <option value="Completed">Completed</option>
                <option value="Scheduled">Scheduled</option>
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="lab-result">Result</label>
              <input
                id="lab-result"
                type="text"
                placeholder="e.g. Normal, 7.2%, Pending"
                value={formData.result}
                onChange={(e) => setFormData((prev) => ({ ...prev, result: e.target.value }))}
              />
            </div>
            <div className="hms-form-field full-width">
              <label htmlFor="lab-notes">Clinical Notes</label>
              <textarea
                id="lab-notes"
                rows="2"
                placeholder="Fasting requirement, special handling, etc."
                value={formData.notes}
                onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </div>
          </div>

          {formError ? <div className="hms-form-error">{formError}</div> : null}

          <div className="hms-form-actions">
            <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              {modalMode === 'edit' ? 'Update Request' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={modalMode === 'view' && Boolean(selectedLab)}
        onClose={() => setModalMode(null)}
        title={`Lab Request ${selectedLab?.id}`}
        subtitle={`${selectedLab?.test} · ${selectedLab?.patient}`}
        size="sm"
      >
        {selectedLab ? (
          <>
            <div className="hms-detail-grid">
              <div className="hms-detail-item"><span>Patient</span><strong>{selectedLab.patient}</strong></div>
              <div className="hms-detail-item"><span>Ordered By</span><strong>{selectedLab.orderedBy}</strong></div>
              <div className="hms-detail-item"><span>Category</span><strong>{selectedLab.category}</strong></div>
              <div className="hms-detail-item"><span>Priority</span><strong>{selectedLab.priority}</strong></div>
              <div className="hms-detail-item"><span>Request Date</span><strong>{selectedLab.date}</strong></div>
              <div className="hms-detail-item"><span>Sample Date</span><strong>{selectedLab.sampleDate || selectedLab.date}</strong></div>
              <div className="hms-detail-item"><span>Status</span><strong>{selectedLab.status}</strong></div>
              <div className="hms-detail-item"><span>Result</span><strong>{selectedLab.result}</strong></div>
              <div className="hms-detail-item full-width"><span>Notes</span><strong>{selectedLab.notes || '—'}</strong></div>
            </div>
            <div className="hms-form-actions">
              <button type="button" className="secondary-btn" onClick={() => openEditModal(selectedLab)}>
                Edit / Update Status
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

export default LaboratoryPage;
