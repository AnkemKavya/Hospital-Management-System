import { useEffect, useMemo, useState } from 'react';
import { FiEye, FiEdit2, FiPrinter, FiDownload, FiSearch } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import MetricBox from '../../components/MetricBox/MetricBox';
import Modal from '../../components/Modal/Modal';
import { useHospital } from '../../context/HospitalContext';
import { formatINR, parseAmount } from '../../utils/currency';
import { formatDisplayDate, nextSequentialId, toInputDate } from '../../utils/formatters';
import './BillingPage.css';

function BillingPage() {
  const {
    visibleInvoices: invoices,
    visiblePatients: patients,
    payments,
    permissions,
    settings,
    focusedRecord,
    setFocusedRecord,
    createInvoice,
    updateInvoice,
    recordPayment,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'view'
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [formError, setFormError] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');

  const [formData, setFormData] = useState({
    invoice: '',
    patient: '',
    date: '2026-09-11',
    dueDate: '2026-09-25',
    service: 'Consultation + Diagnostics',
    consultationCharge: '800',
    roomCharge: '0',
    medicineCharge: '0',
    labCharge: '0',
    otherCharge: '0',
    taxPercent: '5',
    discount: '0',
    insurance: '0',
    status: 'Pending',
  });

  const openCreateModal = () => {
    setFormError('');
    setSelectedInvoice(null);
    setFormData({
      invoice: nextSequentialId(invoices, 'invoice', 'INV-', 1041, 4),
      patient: patients[0]?.name || '',
      date: '2026-09-11',
      dueDate: '2026-09-25',
      service: 'Consultation + Diagnostics',
      consultationCharge: '800',
      roomCharge: '0',
      medicineCharge: '450',
      labCharge: '650',
      otherCharge: '0',
      taxPercent: '5',
      discount: '0',
      insurance: '0',
      status: 'Pending',
    });
    setModalMode('create');
  };

  useEffect(() => {
    if (!focusedRecord) return;
    if (focusedRecord.action === 'new' && permissions.canCreateInvoices) {
      openCreateModal();
      setFocusedRecord(null);
    } else if (focusedRecord.query) {
      setSearch(focusedRecord.query);
      setStatusFilter('All');
      setFocusedRecord(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedRecord]);

  const openEditModal = (inv) => {
    setFormError('');
    setSelectedInvoice(inv);
    setFormData({
      invoice: inv.invoice,
      patient: inv.patient,
      date: toInputDate(inv.date) || '2026-09-11',
      dueDate: toInputDate(inv.dueDate) || '2026-09-25',
      service: inv.service,
      consultationCharge: String(inv.consultationCharge ?? inv.total ?? 0),
      roomCharge: String(inv.roomCharge ?? 0),
      medicineCharge: String(inv.medicineCharge ?? 0),
      labCharge: String(inv.labCharge ?? 0),
      otherCharge: String(inv.otherCharge ?? 0),
      taxPercent: String(inv.taxPercent ?? 0),
      discount: String(inv.discount ?? 0),
      insurance: String(parseAmount(inv.insurance)),
      status: inv.status,
    });
    setModalMode('edit');
  };

  const calculated = useMemo(() => {
    const subtotal =
      Math.max(0, parseAmount(formData.consultationCharge)) +
      Math.max(0, parseAmount(formData.roomCharge)) +
      Math.max(0, parseAmount(formData.medicineCharge)) +
      Math.max(0, parseAmount(formData.labCharge)) +
      Math.max(0, parseAmount(formData.otherCharge));
    const taxRate = Math.max(0, parseAmount(formData.taxPercent));
    const taxAmount = Math.round((subtotal * taxRate) / 100);
    const discountAmount = Math.max(0, parseAmount(formData.discount));
    const total = Math.max(0, subtotal + taxAmount - discountAmount);
    const paidAmount = formData.status === 'Paid' ? total : Math.min(total, Math.max(0, parseAmount(formData.insurance)));
    const balance = Math.max(0, total - paidAmount);
    return { subtotal, taxAmount, discountAmount, total, paidAmount, balance };
  }, [formData]);

  const billingMetrics = useMemo(() => {
    const totalInvoiced = invoices.reduce((s, r) => s + parseAmount(r.total), 0);
    const collected = invoices.reduce((s, r) => {
      if (r.status === 'Paid') return s + parseAmount(r.total);
      return s + parseAmount(r.insurance);
    }, 0);
    const outstanding = invoices.reduce((s, r) => s + parseAmount(r.balance), 0);
    const thisMonth = invoices
      .filter((r) => String(r.date).includes('Sep'))
      .reduce((s, r) => s + parseAmount(r.total), 0);
    return { totalInvoiced, collected, outstanding, thisMonth };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((b) => {
      const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        b.invoice.toLowerCase().includes(q) ||
        b.patient.toLowerCase().includes(q) ||
        b.service.toLowerCase().includes(q)
      );
    });
  }, [invoices, search, statusFilter]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.patient) {
      setFormError('Please select a patient.');
      return;
    }
    if (calculated.total <= 0) {
      setFormError('Total amount must be greater than ₹0.');
      return;
    }

    const derivedStatus =
      formData.status === 'Paid' || calculated.balance === 0
        ? 'Paid'
        : calculated.paidAmount > 0
          ? 'Partial'
          : 'Pending';

    const payload = {
      invoice: formData.invoice,
      patient: formData.patient,
      date: formatDisplayDate(formData.date, settings.preferences.dateFormat),
      dueDate: formatDisplayDate(formData.dueDate, settings.preferences.dateFormat),
      service: formData.service.trim() || 'Hospital Services',
      consultationCharge: parseAmount(formData.consultationCharge),
      roomCharge: parseAmount(formData.roomCharge),
      medicineCharge: parseAmount(formData.medicineCharge),
      labCharge: parseAmount(formData.labCharge),
      otherCharge: parseAmount(formData.otherCharge),
      taxPercent: parseAmount(formData.taxPercent),
      discount: calculated.discountAmount,
      total: calculated.total,
      insurance: calculated.paidAmount,
      balance: derivedStatus === 'Paid' ? 0 : calculated.balance,
      status: derivedStatus,
    };

    const res = modalMode === 'edit' && selectedInvoice
      ? await updateInvoice(selectedInvoice.invoice, payload)
      : await createInvoice(payload);
    if (res && res.ok === false) {
      setFormError(res.error);
      return;
    }
    setModalMode(null);
  };

  const handleDownloadReceipt = (inv) => {
    const lines = [
      `${settings.hospital.name} — TAX INVOICE`,
      `Invoice ID: ${inv.invoice}`,
      `Patient: ${inv.patient}`,
      `Invoice Date: ${inv.date}`,
      `Due Date: ${inv.dueDate || '—'}`,
      `Service: ${inv.service}`,
      `----------------------------------------`,
      `Consultation Charges: ${formatINR(inv.consultationCharge || 0)}`,
      `Room Charges: ${formatINR(inv.roomCharge || 0)}`,
      `Medicine Charges: ${formatINR(inv.medicineCharge || 0)}`,
      `Laboratory Charges: ${formatINR(inv.labCharge || 0)}`,
      `Other Charges: ${formatINR(inv.otherCharge || 0)}`,
      `Tax: ${inv.taxPercent || 0}%`,
      `Discount: ${formatINR(inv.discount || 0)}`,
      `Total Amount: ${formatINR(inv.total)}`,
      `Paid / Insurance: ${formatINR(inv.insurance)}`,
      `Balance Due: ${formatINR(inv.balance)}`,
      `Payment Status: ${inv.status}`,
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${inv.invoice}-receipt.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <TopBar title="Billing" subtitle="Financial records and invoices (INR ₹)" />

      <div className="stats-grid cards-four">
        <MetricBox label="TOTAL INVOICED" value={formatINR(billingMetrics.totalInvoiced)} color="dark" />
        <MetricBox label="COLLECTED" value={formatINR(billingMetrics.collected)} color="green" />
        <MetricBox label="OUTSTANDING" value={formatINR(billingMetrics.outstanding)} color="red" />
        <MetricBox label="THIS MONTH" value={formatINR(billingMetrics.thisMonth)} color="blue" />
      </div>

      <div className="toolbar">
        <div className="search-input">
          <FiSearch />
          <input
            type="text"
            aria-label="Search invoices"
            placeholder="Search by invoice ID, patient or service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="tabs" role="tablist" aria-label="Filter invoices by status">
          {['All', 'Paid', 'Partial', 'Pending'].map((tab) => (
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

      <div className="table-card billing-panel">
        <div className="panel-header with-action">
          <h3>Recent Invoices</h3>
          {permissions.canCreateInvoices ? (
            <button type="button" className="primary-btn small-btn" onClick={openCreateModal}>
              + New Invoice
            </button>
          ) : null}
        </div>
        <table>
          <thead>
            <tr>
              <th>Invoice ID</th>
              <th>Patient</th>
              <th>Date</th>
              <th>Service</th>
              <th>Total</th>
              <th>Paid / Ins.</th>
              <th>Balance</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredInvoices.length > 0 ? (
              filteredInvoices.map((b) => (
                <tr key={b.invoice}>
                  <td>{b.invoice}</td>
                  <td>{b.patient}</td>
                  <td>{b.date}</td>
                  <td>{b.service}</td>
                  <td>{formatINR(b.total)}</td>
                  <td>{formatINR(b.insurance)}</td>
                  <td>{formatINR(b.balance)}</td>
                  <td>
                    <span className={`pill ${b.status === 'Paid' ? 'active' : b.status === 'Partial' ? 'warning' : 'critical'}`}>
                      {b.status}
                    </span>
                  </td>
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="icon-btn"
                      title="View / Print invoice"
                      aria-label={`View ${b.invoice}`}
                      onClick={() => {
                        setSelectedInvoice(b);
                        setPaymentAmount(String(b.balance || ''));
                        setFormError('');
                        setModalMode('view');
                      }}
                    >
                      <FiEye />
                    </button>
                    {permissions.canEditInvoices ? (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Edit invoice"
                        aria-label={`Edit ${b.invoice}`}
                        onClick={() => openEditModal(b)}
                      >
                        <FiEdit2 />
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="9" className="empty-table-cell">
                  No invoices match your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={modalMode === 'create' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? `Edit Invoice — ${selectedInvoice?.invoice}` : 'New Invoice (INR ₹)'}
        subtitle="Automatic Indian Rupee subtotal, tax, discount, and balance calculation"
        size="lg"
      >
        <form onSubmit={handleSave}>
          <div className="hms-form-grid">
            <div className="hms-form-field">
              <label htmlFor="inv-id">Invoice ID</label>
              <input
                id="inv-id"
                type="text"
                value={formData.invoice}
                readOnly={modalMode === 'edit'}
                onChange={(e) => setFormData((prev) => ({ ...prev, invoice: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="inv-patient">Patient Selection *</label>
              <select
                id="inv-patient"
                value={formData.patient}
                onChange={(e) => setFormData((prev) => ({ ...prev, patient: e.target.value }))}
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.name}>{p.name} ({p.id})</option>
                ))}
              </select>
            </div>
            <div className="hms-form-field">
              <label htmlFor="inv-date">Invoice Date</label>
              <input
                id="inv-date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="inv-due">Due Date</label>
              <input
                id="inv-due"
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData((prev) => ({ ...prev, dueDate: e.target.value }))}
              />
            </div>
            <div className="hms-form-field full-width">
              <label htmlFor="inv-service">Service Summary</label>
              <input
                id="inv-service"
                type="text"
                value={formData.service}
                onChange={(e) => setFormData((prev) => ({ ...prev, service: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="inv-consult">Consultation Charges (₹)</label>
              <input
                id="inv-consult"
                type="number"
                min="0"
                value={formData.consultationCharge}
                onChange={(e) => setFormData((prev) => ({ ...prev, consultationCharge: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="inv-room">Room Charges (₹)</label>
              <input
                id="inv-room"
                type="number"
                min="0"
                value={formData.roomCharge}
                onChange={(e) => setFormData((prev) => ({ ...prev, roomCharge: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="inv-med">Medicine Charges (₹)</label>
              <input
                id="inv-med"
                type="number"
                min="0"
                value={formData.medicineCharge}
                onChange={(e) => setFormData((prev) => ({ ...prev, medicineCharge: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="inv-lab">Laboratory Charges (₹)</label>
              <input
                id="inv-lab"
                type="number"
                min="0"
                value={formData.labCharge}
                onChange={(e) => setFormData((prev) => ({ ...prev, labCharge: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="inv-other">Other Service Charges (₹)</label>
              <input
                id="inv-other"
                type="number"
                min="0"
                value={formData.otherCharge}
                onChange={(e) => setFormData((prev) => ({ ...prev, otherCharge: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="inv-tax">Tax (%)</label>
              <input
                id="inv-tax"
                type="number"
                min="0"
                max="100"
                value={formData.taxPercent}
                onChange={(e) => setFormData((prev) => ({ ...prev, taxPercent: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="inv-discount">Discount (₹)</label>
              <input
                id="inv-discount"
                type="number"
                min="0"
                value={formData.discount}
                onChange={(e) => setFormData((prev) => ({ ...prev, discount: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="inv-paid">Paid / Insurance (₹)</label>
              <input
                id="inv-paid"
                type="number"
                min="0"
                value={formData.insurance}
                onChange={(e) => setFormData((prev) => ({ ...prev, insurance: e.target.value }))}
              />
            </div>
            <div className="hms-form-field">
              <label htmlFor="inv-status">Payment Status</label>
              <select
                id="inv-status"
                value={formData.status}
                onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
              >
                <option value="Pending">Pending</option>
                <option value="Partial">Partial</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
          </div>

          <div className="hms-form-summary">
            <div>
              <span>Subtotal + Tax ({formatINR(calculated.taxAmount)})</span>
              <strong>{formatINR(calculated.subtotal + calculated.taxAmount)}</strong>
            </div>
            <div>
              <span>Total Amount</span>
              <strong>{formatINR(calculated.total)}</strong>
            </div>
            <div>
              <span>Balance Due</span>
              <strong>{formatINR(calculated.balance)}</strong>
            </div>
          </div>

          {formError ? <div className="hms-form-error">{formError}</div> : null}

          <div className="hms-form-actions">
            <button type="button" className="secondary-btn" onClick={() => setModalMode(null)}>
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              {modalMode === 'edit' ? 'Update Invoice' : 'Save Invoice'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={modalMode === 'view' && Boolean(selectedInvoice)}
        onClose={() => setModalMode(null)}
        title={`Invoice ${selectedInvoice?.invoice}`}
        subtitle={`${settings.hospital.name} · ${selectedInvoice?.patient}`}
        size="md"
      >
        {selectedInvoice ? (
          (() => {
            const liveInv = invoices.find((i) => i.invoice === selectedInvoice.invoice) || selectedInvoice;
            const invPayments = (payments || []).filter((p) => p.invoice === liveInv.invoice);
            return (
              <>
                <div className="hms-detail-grid">
                  <div className="hms-detail-item"><span>Patient</span><strong>{liveInv.patient}</strong></div>
                  <div className="hms-detail-item"><span>Payment Status</span><strong>{liveInv.status}</strong></div>
                  <div className="hms-detail-item"><span>Invoice Date</span><strong>{liveInv.date}</strong></div>
                  <div className="hms-detail-item"><span>Due Date</span><strong>{liveInv.dueDate || '—'}</strong></div>
                  <div className="hms-detail-item"><span>Consultation</span><strong>{formatINR(liveInv.consultationCharge || 0)}</strong></div>
                  <div className="hms-detail-item"><span>Room Charges</span><strong>{formatINR(liveInv.roomCharge || 0)}</strong></div>
                  <div className="hms-detail-item"><span>Medicine</span><strong>{formatINR(liveInv.medicineCharge || 0)}</strong></div>
                  <div className="hms-detail-item"><span>Laboratory</span><strong>{formatINR(liveInv.labCharge || 0)}</strong></div>
                  <div className="hms-detail-item"><span>Total Amount</span><strong>{formatINR(liveInv.total)}</strong></div>
                  <div className="hms-detail-item"><span>Balance Due</span><strong>{formatINR(liveInv.balance)}</strong></div>
                </div>

                {invPayments.length > 0 ? (
                  <>
                    <h4 className="hms-section-subtitle">Payment History ({invPayments.length})</h4>
                    <div className="hms-inline-list">
                      {invPayments.map((pay) => (
                        <div key={pay.id} className="hms-inline-row">
                          <span><strong>{pay.id}</strong> · {pay.paymentMethod}</span>
                          <span>{formatINR(pay.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : null}

                {permissions.canEditInvoices && Number(liveInv.balance) > 0 && liveInv.status !== 'Cancelled' ? (
                  <form
                    style={{ marginTop: '10px', padding: '10px', borderRadius: '10px', background: '#F0F7F5', border: '1px solid #DFEAE6' }}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const amt = parseAmount(paymentAmount);
                      if (amt <= 0) {
                        setFormError('Payment amount must be greater than ₹0.');
                        return;
                      }
                      const res = await recordPayment(liveInv.invoice, { amount: amt, paymentMethod });
                      if (!res.ok) {
                        setFormError(res.error);
                        return;
                      }
                      setFormError('');
                      setPaymentAmount('');
                    }}
                  >
                    <div className="hms-form-grid">
                      <div className="hms-form-field">
                        <label htmlFor="pay-amt">Record Payment (₹)</label>
                        <input
                          id="pay-amt"
                          type="number"
                          min="1"
                          step="0.01"
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                        />
                      </div>
                      <div className="hms-form-field">
                        <label htmlFor="pay-method">Method</label>
                        <select
                          id="pay-method"
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                        >
                          <option value="UPI">UPI</option>
                          <option value="Card">Card</option>
                          <option value="Cash">Cash</option>
                          <option value="Insurance">Insurance</option>
                        </select>
                      </div>
                    </div>
                    {formError ? <div className="hms-form-error">{formError}</div> : null}
                    <div style={{ marginTop: '8px' }}>
                      <button type="submit" className="primary-sm">Record Payment</button>
                    </div>
                  </form>
                ) : null}

                <div className="hms-form-actions">
                  <button type="button" className="secondary-btn" onClick={() => handleDownloadReceipt(liveInv)}>
                    <FiDownload /> Download
                  </button>
                  <button type="button" className="secondary-btn" onClick={() => window.print()}>
                    <FiPrinter /> Print
                  </button>
                  <button type="button" className="primary-sm" onClick={() => setModalMode(null)}>
                    Close
                  </button>
                </div>
              </>
            );
          })()
        ) : null}
      </Modal>
    </>
  );
}

export default BillingPage;
