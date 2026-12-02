import { useEffect, useMemo, useState } from 'react';
import { FiEdit2, FiTrash2, FiPlus, FiMinus, FiSearch } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import Modal from '../../components/Modal/Modal';
import { useHospital } from '../../context/HospitalContext';
import { formatINR, parseAmount } from '../../utils/currency';
import { formatDisplayDate, nextSequentialId, toInputDate } from '../../utils/formatters';
import './PharmacyPage.css';

const DRUG_CATEGORIES = ['Antibiotic', 'Antidiabetic', 'Antihypertensive', 'NSAID', 'Statin', 'PPI', 'Analgesic', 'Other'];

function PharmacyPage() {
  const {
    pharmacy,
    permissions,
    settings,
    focusedRecord,
    setFocusedRecord,
    addDrug,
    updateDrug,
    deleteDrug,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | 'delete'
  const [selectedDrug, setSelectedDrug] = useState(null);
  const [formError, setFormError] = useState('');

  const [formData, setFormData] = useState({
    id: '',
    name: '',
    category: 'Antibiotic',
    supplier: '',
    batchNumber: '',
    stock: '100',
    reorder: '50',
    price: '25.00',
    expiry: '2027-06-30',
    status: 'Active',
  });

  const openAddModal = () => {
    setFormError('');
    setSelectedDrug(null);
    setFormData({
      id: nextSequentialId(pharmacy, 'id', 'MED-', 1, 2),
      name: '',
      category: 'Antibiotic',
      supplier: 'MediSupply India',
      batchNumber: `BCH-26${String(pharmacy.length + 11)}`,
      stock: '120',
      reorder: '50',
      price: '24.50',
      expiry: '2027-08-31',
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

  const openEditModal = (drug) => {
    setFormError('');
    setSelectedDrug(drug);
    setFormData({
      id: drug.id,
      name: drug.name,
      category: drug.category,
      supplier: drug.supplier,
      batchNumber: drug.batchNumber || '',
      stock: String(drug.stock),
      reorder: String(drug.reorder),
      price: String(parseAmount(drug.price)),
      expiry: toInputDate(drug.expiry) || '2027-06-30',
      status: drug.status,
    });
    setModalMode('edit');
  };

  const alertsSummary = useMemo(() => {
    const lowStock = pharmacy.filter((d) => Number(d.stock) <= Number(d.reorder));
    const expiring = pharmacy.filter((d) => /2026/.test(String(d.expiry)) && /(Sep|Oct|Nov|Dec|\b2026-09|\b2026-10|\b2026-11|\b2026-12)/i.test(String(d.expiry)));
    return { lowStock, expiring };
  }, [pharmacy]);

  const filteredDrugs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pharmacy.filter((row) => {
      const isExpiring = /2026/.test(String(row.expiry)) && /(Sep|Oct|Nov|Dec|\b2026-09|\b2026-10|\b2026-11|\b2026-12)/i.test(String(row.expiry));
      const matchesFilter =
        statusFilter === 'All' ||
        (statusFilter === 'Expiring Soon' ? isExpiring : row.status === statusFilter);
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        row.id.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q) ||
        row.supplier.toLowerCase().includes(q)
      );
    });
  }, [pharmacy, search, statusFilter]);

  const adjustStock = (drug, delta) => {
    const nextStock = Math.max(0, Number(drug.stock) + delta);
    const nextStatus = nextStock <= Number(drug.reorder) ? 'Low Stock' : 'Active';
    updateDrug(drug.id, { stock: nextStock, status: nextStatus });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Drug Name is required.');
      return;
    }
    if (!formData.supplier.trim()) {
      setFormError('Manufacturer / Supplier is required.');
      return;
    }
    const qty = Number(formData.stock);
    const reorder = Number(formData.reorder);
    const unitPrice = parseAmount(formData.price);
    if (!Number.isFinite(qty) || qty < 0) {
      setFormError('Quantity must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      setFormError('Unit Price (₹) must be greater than 0.');
      return;
    }

    const derivedStatus = qty <= reorder ? 'Low Stock' : formData.status;
    const payload = {
      id: formData.id,
      name: formData.name.trim(),
      category: formData.category,
      supplier: formData.supplier.trim(),
      batchNumber: formData.batchNumber.trim() || 'BCH-2601',
      stock: qty,
      reorder: Number.isFinite(reorder) ? reorder : 50,
      price: unitPrice,
      expiry: formatDisplayDate(formData.expiry, settings.preferences.dateFormat),
      status: derivedStatus,
    };

    const res = modalMode === 'edit' && selectedDrug
      ? await updateDrug(selectedDrug.id, payload)
      : await addDrug(payload);
    if (res && res.ok === false) {
      setFormError(res.error);
      return;
    }
    setModalMode(null);
  };

  return (
    <>
      <TopBar title="Pharmacy" subtitle="Drug inventory and dispensing (INR ₹)" />

      {alertsSummary.lowStock.length > 0 || alertsSummary.expiring.length > 0 ? (
        <div className="hms-alert-banner">
          <span>
            ⚠ Inventory Alert: {alertsSummary.lowStock.length} low-stock medicine(s) · {alertsSummary.expiring.length} expiring soon
          </span>
          <button
            type="button"
            className="text-button"
            onClick={() => setStatusFilter('Low Stock')}
          >
            View Low Stock ›
          </button>
        </div>
      ) : null}

      <div className="toolbar">
        <div className="search-input">
          <FiSearch />
          <input
            type="text"
            aria-label="Search medicines"
            placeholder="Search by ID, drug name, category or manufacturer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="tabs" role="tablist" aria-label="Filter pharmacy stock">
          {['All', 'Active', 'Low Stock', 'Expiring Soon'].map((tab) => (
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

      <div className="table-card pharmacy-panel">
        <div className="panel-header with-action">
          <h3>Drug Inventory</h3>
          <button type="button" className="primary-btn small-btn" onClick={openAddModal}>
            + Add Drug
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Drug Name</th>
              <th>Category</th>
              <th>Stock</th>
              <th>Reorder Pt.</th>
              <th>Expiry</th>
              <th>Manufacturer</th>
              <th>Unit Price</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredDrugs.length > 0 ? (
              filteredDrugs.map((row) => (
                <tr key={row.id}>
                  <td>{row.id}</td>
                  <td>
                    <div className="patient-name-wrap">
                      <strong>{row.name}</strong>
                      <small>{row.batchNumber || 'BCH-26'}</small>
                    </div>
                  </td>
                  <td>{row.category}</td>
                  <td>{row.stock}</td>
                  <td>{row.reorder}</td>
                  <td>{row.expiry}</td>
                  <td>{row.supplier}</td>
                  <td>{formatINR(row.price, { forceDecimals: true })}</td>
                  <td>
                    <span className={`pill ${row.status === 'Low Stock' || row.status === 'Out of Stock' ? 'critical' : 'active'}`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="icon-btn"
                      title="Dispense 1 unit"
                      aria-label={`Dispense ${row.name}`}
                      onClick={() => adjustStock(row, -1)}
                    >
                      <FiMinus />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Restock 10 units"
                      aria-label={`Restock ${row.name}`}
                      onClick={() => adjustStock(row, 10)}
                    >
                      <FiPlus />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Edit drug"
                      aria-label={`Edit ${row.name}`}
                      onClick={() => openEditModal(row)}
                    >
                      <FiEdit2 />
                    </button>
                    {permissions.canDeletePharmacy ? (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Delete drug"
                        aria-label={`Delete ${row.name}`}
                        onClick={() => {
                          setSelectedDrug(row);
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
                <td colSpan="10" className="empty-table-cell">
                  No medicines match your search or filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={modalMode === 'add' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? `Edit Drug — ${selectedDrug?.name}` : 'Add Drug'}
        subtitle="Manage medicine stock, pricing in INR (₹), and expiry dates"
        size="md"
      >
        <form onSubmit={handleSave}>
          <div className="hms-form-grid">
            <div className="hms-form-field">
              <label htmlFor="med-id">Drug ID</label>
              <input
                id="med-id"
                type="text"
                value={formData.id}
                readOnly={modalMode === 'edit'}
                onChange={(e) => setFormData((prev) => ({ ...prev, id: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="med-name">Drug Name *</label>
              <input
                id="med-name"
                type="text"
                placeholder="e.g. Paracetamol 650mg"
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="med-cat">Category</label>
              <select
                id="med-cat"
                value={formData.category}
                onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
              >
                {DRUG_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="med-mfg">Manufacturer *</label>
              <input
                id="med-mfg"
                type="text"
                value={formData.supplier}
                onChange={(e) => setFormData((prev) => ({ ...prev, supplier: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="med-batch">Batch Number</label>
              <input
                id="med-batch"
                type="text"
                value={formData.batchNumber}
                onChange={(e) => setFormData((prev) => ({ ...prev, batchNumber: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="med-qty">Quantity *</label>
              <input
                id="med-qty"
                type="number"
                min="0"
                value={formData.stock}
                onChange={(e) => setFormData((prev) => ({ ...prev, stock: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="med-reorder">Reorder Point</label>
              <input
                id="med-reorder"
                type="number"
                min="0"
                value={formData.reorder}
                onChange={(e) => setFormData((prev) => ({ ...prev, reorder: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="med-price">Unit Price (₹) *</label>
              <input
                id="med-price"
                type="number"
                min="0"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData((prev) => ({ ...prev, price: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="med-expiry">Expiry Date</label>
              <input
                id="med-expiry"
                type="date"
                value={formData.expiry}
                onChange={(e) => setFormData((prev) => ({ ...prev, expiry: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="med-status">Stock Status</label>
              <select
                id="med-status"
                value={formData.status}
                onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
              >
                <option value="Active">Active</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>
          </div>

          {formError ? <div className="hms-form-error">{formError}</div> : null}

          <div className="hms-form-actions">
            <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              {modalMode === 'edit' ? 'Update Drug' : 'Save Drug'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={modalMode === 'delete' && Boolean(selectedDrug)}
        onClose={() => setModalMode(null)}
        title="Delete Drug Record"
        subtitle="Remove medicine from pharmacy inventory"
        size="sm"
      >
        <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: '#193D3B' }}>
          Delete <strong>{selectedDrug?.name}</strong> ({selectedDrug?.id})?
        </p>
        <div className="hms-form-actions">
          <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="danger-sm"
            onClick={() => {
              deleteDrug(selectedDrug.id);
              setModalMode(null);
            }}
          >
            Delete Drug
          </button>
        </div>
      </Modal>
    </>
  );
}

export default PharmacyPage;
