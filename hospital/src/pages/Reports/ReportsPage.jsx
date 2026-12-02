import { useMemo, useState } from 'react';
import { FiDownload, FiPrinter } from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import { useHospital } from '../../context/HospitalContext';
import { formatINR, parseAmount } from '../../utils/currency';
import './Reports.css';

const REPORT_CATEGORIES = [
  'All',
  'Patients',
  'Appointments',
  'Doctors',
  'Admissions',
  'Billing',
  'Pharmacy',
  'Laboratory',
];

function isWithinRange(dateStr, fromDate, toDate) {
  if (!fromDate && !toDate) return true;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return true;
  if (fromDate && parsed < new Date(`${fromDate}T00:00:00`)) return false;
  if (toDate && parsed > new Date(`${toDate}T23:59:59`)) return false;
  return true;
}

function toCsvValue(val) {
  const s = String(val ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

function ReportsPage() {
  const {
    visiblePatients: patients,
    doctors,
    visibleAppointments: appointments,
    visibleAdmissions: admissions,
    visibleInvoices: invoices,
    pharmacy,
    visibleLabRequests: labRequests,
    wardOccupancy,
    role,
    permissions,
    showToast,
  } = useHospital();

  const allowedCategories = useMemo(() => {
    if (role === 'Billing') return ['Billing'];
    if (role === 'Pharmacy') return ['Pharmacy'];
    return REPORT_CATEGORIES;
  }, [role]);

  const [category, setCategory] = useState('All');
  const activeCategory = allowedCategories.includes(category) ? category : allowedCategories[0];
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const filtered = useMemo(() => ({
    patients: patients.filter((p) => isWithinRange(p.admitted, fromDate, toDate)),
    appointments: appointments.filter((a) => isWithinRange(a.date, fromDate, toDate)),
    doctors,
    admissions: admissions.filter((a) => isWithinRange(a.admitted, fromDate, toDate)),
    invoices: invoices.filter((i) => isWithinRange(i.date, fromDate, toDate)),
    pharmacy,
    labRequests: labRequests.filter((l) => isWithinRange(l.date, fromDate, toDate)),
  }), [patients, appointments, doctors, admissions, invoices, pharmacy, labRequests, fromDate, toDate]);

  const metrics = useMemo(() => {
    const totalBilled = filtered.invoices.reduce((s, r) => s + parseAmount(r.total), 0);
    const totalCollected = filtered.invoices.reduce(
      (s, r) => s + (r.status === 'Paid' ? parseAmount(r.total) : parseAmount(r.insurance)),
      0
    );
    const totalOutstanding = filtered.invoices.reduce((s, r) => s + parseAmount(r.balance), 0);
    const inventoryValue = filtered.pharmacy.reduce(
      (s, d) => s + Number(d.stock) * parseAmount(d.price),
      0
    );
    const lowStockCount = filtered.pharmacy.filter((d) => Number(d.stock) <= Number(d.reorder)).length;
    const completedLabs = filtered.labRequests.filter((l) => l.status === 'Completed').length;

    return {
      totalBilled,
      totalCollected,
      totalOutstanding,
      inventoryValue,
      lowStockCount,
      completedLabs,
    };
  }, [filtered]);

  const showSection = (cat) =>
    (cat === 'Doctors' ? role === 'Administrator' : allowedCategories.includes(cat)) &&
    (activeCategory === 'All' || activeCategory === cat);

  const handleExportCsv = () => {
    const sections = [];

    if (showSection('Patients')) {
      sections.push(['--- PATIENT REPORTS ---']);
      sections.push(['Patient ID', 'Name', 'Age/Gender', 'Blood', 'Condition', 'Doctor', 'Admitted', 'Status']);
      filtered.patients.forEach((p) =>
        sections.push([p.id, p.name, `${p.age}/${p.gender}`, p.blood, p.condition, p.doctor, p.admitted, p.status])
      );
      sections.push([]);
    }

    if (showSection('Appointments')) {
      sections.push(['--- APPOINTMENT REPORTS ---']);
      sections.push(['Appointment ID', 'Patient', 'Department', 'Doctor', 'Date', 'Time', 'Type', 'Status']);
      filtered.appointments.forEach((a) =>
        sections.push([a.id, a.patient, a.department || 'General Medicine', a.doctor, a.date, a.time, a.type, a.status])
      );
      sections.push([]);
    }

    if (showSection('Doctors')) {
      sections.push(['--- DOCTOR REPORTS ---']);
      sections.push(['Doctor ID', 'Name', 'Specialty', 'Department', 'Working Days', 'Working Hours', 'Availability', 'Leave Status']);
      filtered.doctors.forEach((d) =>
        sections.push([d.id, d.name, d.specialty, d.department || d.specialty, d.days, d.workingHours || '', d.status, d.leaveStatus || 'Active'])
      );
      sections.push([]);
    }

    if (showSection('Admissions')) {
      sections.push(['--- ADMISSION REPORTS ---']);
      sections.push(['Admission ID', 'Patient', 'Condition', 'Category', 'Room / Bed', 'Doctor', 'Admitted', 'Days', 'Status']);
      filtered.admissions.forEach((a) =>
        sections.push([
          a.id,
          a.patient,
          a.condition,
          a.admissionCategory || a.ward,
          a.room ? `${a.room} (${a.bed})` : a.bed,
          a.doctor,
          a.admitted,
          a.days,
          a.status,
        ])
      );
      sections.push([]);
    }

    if (showSection('Billing')) {
      sections.push(['--- BILLING & REVENUE REPORTS (INR) ---']);
      sections.push(['Invoice ID', 'Patient', 'Date', 'Service', 'Total (INR)', 'Paid/Ins (INR)', 'Balance (INR)', 'Status']);
      filtered.invoices.forEach((i) =>
        sections.push([i.invoice, i.patient, i.date, i.service, formatINR(i.total), formatINR(i.insurance), formatINR(i.balance), i.status])
      );
      sections.push([]);
    }

    if (showSection('Pharmacy')) {
      sections.push(['--- PHARMACY & INVENTORY REPORTS (INR) ---']);
      sections.push(['Drug ID', 'Name', 'Category', 'Stock', 'Reorder', 'Unit Price (INR)', 'Expiry', 'Status']);
      filtered.pharmacy.forEach((m) =>
        sections.push([m.id, m.name, m.category, m.stock, m.reorder, formatINR(m.price, { forceDecimals: true }), m.expiry, m.status])
      );
      sections.push([]);
    }

    if (showSection('Laboratory')) {
      sections.push(['--- LABORATORY REPORTS ---']);
      sections.push(['Lab ID', 'Patient', 'Test', 'Category', 'Ordered By', 'Date', 'Status', 'Result']);
      filtered.labRequests.forEach((l) =>
        sections.push([l.id, l.patient, l.test, l.category, l.orderedBy, l.date, l.status, l.result])
      );
    }

    const csvContent = sections.map((row) => row.map(toCsvValue).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `medix-report-${activeCategory.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${activeCategory} report CSV.`);
  };

  return (
    <div className="reports-page">
      <TopBar title="Reports" subtitle="Clinical, operational, and INR financial analytics" />

      <div className="reports-filter-bar panel">
        <div className="tabs" role="tablist" aria-label="Filter reports by category">
          {allowedCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`tab ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="reports-date-controls">
          <label className="report-date-label">
            <span>From</span>
            <input
              type="date"
              aria-label="Report start date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </label>
          <label className="report-date-label">
            <span>To</span>
            <input
              type="date"
              aria-label="Report end date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </label>
          {fromDate || toDate ? (
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                setFromDate('');
                setToDate('');
              }}
            >
              Reset
            </button>
          ) : null}
          {permissions.canExportReports ? (
            <>
              <button type="button" className="secondary-btn" onClick={handleExportCsv}>
                <FiDownload /> Export CSV
              </button>
              <button type="button" className="primary-sm" onClick={() => window.print()}>
                <FiPrinter /> Export PDF
              </button>
            </>
          ) : null}
        </div>
      </div>

      <div className="report-kpi-grid">
        {allowedCategories.includes('Patients') ? (
          <div className="report-kpi-card">
            <span>PATIENT RECORDS</span>
            <strong>{filtered.patients.length}</strong>
            <small>{filtered.patients.filter((p) => p.status === 'Critical').length} critical</small>
          </div>
        ) : null}
        {allowedCategories.includes('Appointments') ? (
          <div className="report-kpi-card">
            <span>APPOINTMENTS</span>
            <strong>{filtered.appointments.length}</strong>
            <small>{filtered.appointments.filter((a) => a.status === 'Confirmed').length} confirmed</small>
          </div>
        ) : null}
        {allowedCategories.includes('Billing') ? (
          <div className="report-kpi-card">
            <span>BILLED REVENUE</span>
            <strong>{formatINR(metrics.totalBilled)}</strong>
            <small>Collected {formatINR(metrics.totalCollected)}</small>
          </div>
        ) : null}
        {allowedCategories.includes('Pharmacy') ? (
          <div className="report-kpi-card">
            <span>PHARMACY &amp; STOCK</span>
            <strong>{formatINR(metrics.inventoryValue)}</strong>
            <small>
              {metrics.lowStockCount} low stock
              {allowedCategories.includes('Laboratory') ? ` · ${metrics.completedLabs} labs done` : ''}
            </small>
          </div>
        ) : null}
      </div>

      {showSection('Billing') ? (
        <section className="table-card report-section">
          <div className="panel-header with-action">
            <h3>Billing & Revenue Report (INR ₹)</h3>
            <span className="pill active">
              Outstanding: {formatINR(metrics.totalOutstanding)}
            </span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Invoice ID</th>
                <th>Patient</th>
                <th>Date</th>
                <th>Service</th>
                <th>Total</th>
                <th>Collected</th>
                <th>Balance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.invoices.map((inv) => (
                <tr key={inv.invoice}>
                  <td>{inv.invoice}</td>
                  <td>{inv.patient}</td>
                  <td>{inv.date}</td>
                  <td>{inv.service}</td>
                  <td>{formatINR(inv.total)}</td>
                  <td>{formatINR(inv.status === 'Paid' ? inv.total : inv.insurance)}</td>
                  <td>{formatINR(inv.balance)}</td>
                  <td><span className={`pill ${inv.status === 'Paid' ? 'active' : inv.status === 'Partial' ? 'warning' : 'critical'}`}>{inv.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {showSection('Patients') ? (
        <section className="table-card report-section">
          <div className="panel-header with-action">
            <h3>Patient Report</h3>
            <span className="pill soft">{filtered.patients.length} records</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Name</th>
                <th>Age / Gender</th>
                <th>Condition</th>
                <th>Assigned Doctor</th>
                <th>Admitted</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.patients.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.name}</td>
                  <td>{p.age} / {p.gender}</td>
                  <td>{p.condition}</td>
                  <td>{p.doctor}</td>
                  <td>{p.admitted}</td>
                  <td><span className={`pill ${p.status === 'Critical' ? 'critical' : p.status === 'Discharged' ? 'muted' : 'active'}`}>{p.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {showSection('Appointments') ? (
        <section className="table-card report-section">
          <div className="panel-header with-action">
            <h3>Appointment Report</h3>
            <span className="pill soft">{filtered.appointments.length} visits</span>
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
              </tr>
            </thead>
            <tbody>
              {filtered.appointments.map((a) => (
                <tr key={a.id}>
                  <td>{a.id}</td>
                  <td>{a.patient}</td>
                  <td>{a.department || 'General Medicine'}</td>
                  <td>{a.doctor}</td>
                  <td>{a.date}</td>
                  <td>{a.time}</td>
                  <td>{a.type}</td>
                  <td><span className={`pill ${a.status === 'Confirmed' ? 'active' : a.status === 'In Progress' ? 'warning' : a.status === 'Cancelled' ? 'critical' : 'soft'}`}>{a.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {showSection('Doctors') ? (
        <section className="table-card report-section">
          <div className="panel-header with-action">
            <h3>Doctor Workload &amp; Availability Report</h3>
            <span className="pill active">{doctors.filter((d) => d.status === 'Available').length} Available</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Doctor ID</th>
                <th>Doctor</th>
                <th>Specialty</th>
                <th>Department</th>
                <th>Working Days</th>
                <th>Working Hours</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.doctors.map((d) => (
                <tr key={d.id || d.name}>
                  <td>{d.id}</td>
                  <td>{d.name}</td>
                  <td>{d.specialty}</td>
                  <td>{d.department || d.specialty}</td>
                  <td>{d.days}</td>
                  <td>{d.workingHours || '—'}</td>
                  <td><span className={`pill ${d.status === 'Available' ? 'active' : d.status === 'On Leave' ? 'warning' : 'critical'}`}>{d.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {showSection('Admissions') ? (
        <section className="table-card report-section">
          <div className="panel-header with-action">
            <h3>Admission &amp; Ward Report</h3>
            <span className="pill soft">
              {wardOccupancy.reduce((s, w) => s + w.current, 0)} / {wardOccupancy.reduce((s, w) => s + w.total, 0)} Beds Occupied
            </span>
          </div>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Patient</th>
                <th>Category</th>
                <th>Room / Bed</th>
                <th>Diagnosis</th>
                <th>Doctor</th>
                <th>Days</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.admissions.map((a) => (
                <tr key={a.id || a.bed}>
                  <td>{a.id}</td>
                  <td>{a.patient}</td>
                  <td>{a.admissionCategory || a.ward}</td>
                  <td>{a.room ? `${a.room} · ${a.bed}` : a.bed}</td>
                  <td>{a.condition}</td>
                  <td>{a.doctor}</td>
                  <td>{a.days}</td>
                  <td><span className={`pill ${a.status === 'Critical' ? 'critical' : a.status === 'Discharged' ? 'muted' : 'active'}`}>{a.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {showSection('Pharmacy') ? (
        <section className="table-card report-section">
          <div className="panel-header with-action">
            <h3>Pharmacy & Inventory Valuation Report (INR ₹)</h3>
            <span className="pill active">Stock Value: {formatINR(metrics.inventoryValue)}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Drug ID</th>
                <th>Medicine</th>
                <th>Category</th>
                <th>Stock</th>
                <th>Unit Price</th>
                <th>Stock Value</th>
                <th>Expiry</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.pharmacy.map((m) => (
                <tr key={m.id}>
                  <td>{m.id}</td>
                  <td>{m.name}</td>
                  <td>{m.category}</td>
                  <td>{m.stock}</td>
                  <td>{formatINR(m.price, { forceDecimals: true })}</td>
                  <td>{formatINR(Number(m.stock) * parseAmount(m.price))}</td>
                  <td>{m.expiry}</td>
                  <td><span className={`pill ${m.status === 'Low Stock' ? 'critical' : 'active'}`}>{m.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {showSection('Laboratory') ? (
        <section className="table-card report-section">
          <div className="panel-header with-action">
            <h3>Laboratory Diagnostics Report</h3>
            <span className="pill soft">{metrics.completedLabs} Completed</span>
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
              </tr>
            </thead>
            <tbody>
              {filtered.labRequests.map((l) => (
                <tr key={l.id}>
                  <td>{l.id}</td>
                  <td>{l.patient}</td>
                  <td>{l.test}</td>
                  <td>{l.orderedBy}</td>
                  <td>{l.date}</td>
                  <td><span className={`pill ${l.status === 'Completed' ? 'active' : l.status === 'Processing' ? 'soft' : l.status === 'Pending' ? 'critical' : 'info'}`}>{l.status}</span></td>
                  <td>{l.result}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}

export default ReportsPage;
