import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  patientRows as initialPatientRows,
  doctors as initialDoctors,
  appointments as initialAppointments,
  admissions as initialAdmissions,
  billingRows as initialBillingRows,
  pharmacyRows as initialPharmacyRows,
  labRows as initialLabRows,
  wardOccupancy as initialWardOccupancy,
  alerts as initialAlerts,
  dashboardStats as initialDashboardStats,
} from '../data/mockData';
import { formatINR, parseAmount } from '../utils/currency';
import { getInitials, nextSequentialId } from '../utils/formatters';

const STORAGE_KEY = 'medireach_hms_state_v1';

const ROLE_PERMISSIONS = {
  Administrator: {
    pages: ['Dashboard', 'Patients', 'Doctors', 'Appointments', 'Admissions', 'Billing', 'Pharmacy', 'Laboratory', 'Reports', 'Settings'],
    canManageDoctors: true,
    canDeletePatients: true,
    canDeletePharmacy: true,
    canCreateInvoices: true,
    canEditInvoices: true,
    canExportReports: true,
    canEditHospitalSettings: true,
    canEditSecurity: true,
  },
  Manager: {
    pages: ['Dashboard', 'Patients', 'Doctors', 'Appointments', 'Admissions', 'Billing', 'Pharmacy', 'Laboratory', 'Reports', 'Settings'],
    canManageDoctors: true,
    canDeletePatients: true,
    canDeletePharmacy: true,
    canCreateInvoices: true,
    canEditInvoices: true,
    canExportReports: true,
    canEditHospitalSettings: true,
    canEditSecurity: false,
  },
  Employee: {
    pages: ['Dashboard', 'Patients', 'Doctors', 'Appointments', 'Admissions', 'Pharmacy', 'Laboratory', 'Settings'],
    canManageDoctors: false,
    canDeletePatients: false,
    canDeletePharmacy: false,
    canCreateInvoices: false,
    canEditInvoices: false,
    canExportReports: false,
    canEditHospitalSettings: false,
    canEditSecurity: false,
  },
};

const DEFAULT_SETTINGS = {
  hospital: {
    name: 'Medix HMS',
    address: '42 Greenview Medical Avenue, Bengaluru 560001',
    phone: '+91 80 4120 8890',
    email: 'care@medixhospital.in',
    logoText: '❤',
  },
  profile: {
    name: 'James Dawson',
    email: 'admin@medixhospital.com',
    phone: '+91 98450 22190',
    department: 'Hospital Administration',
  },
  preferences: {
    currency: 'INR',
    dateFormat: 'MMM D, YYYY',
    notifyLowStock: true,
    notifyPendingLabs: true,
    notifyPendingPayments: true,
    notifyAppointments: true,
    compactTables: true,
  },
  security: {
    sessionTimeout: '60',
    twoFactorEnabled: true,
    passwordUpdatedAt: 'Sep 01, 2026',
  },
};

function normalizeInitialPatients() {
  return initialPatientRows.map((p, idx) => ({
    ...p,
    phone: p.phone || `+91 98201 ${String(10410 + idx * 137).padStart(5, '0')}`,
    address: p.address || `${18 + idx * 7} Residency Road, Bengaluru`,
  }));
}

function normalizeInitialDoctors() {
  return initialDoctors.map((d, idx) => ({
    id: d.id || `DOC-${String(idx + 1).padStart(3, '0')}`,
    ...d,
    email: d.email || `${d.name.replace(/^Dr\.\s*/i, '').toLowerCase().replace(/[^a-z]+/g, '.')}@medixhospital.in`,
    phone: d.phone || `+91 98801 ${String(44200 + idx * 119).padStart(5, '0')}`,
    room: d.room || `OPD-${201 + idx}`,
  }));
}

function normalizeInitialAppointments() {
  return initialAppointments.map((a) => ({
    ...a,
    reason: a.reason || `${a.type} review with ${a.doctor}`,
  }));
}

function normalizeInitialAdmissions() {
  const deptMap = {
    General: 'General Medicine',
    ICU: 'Critical Care',
    Cardiology: 'Cardiology',
    Pediatrics: 'Pediatrics',
    Surgery: 'Surgery',
  };
  return initialAdmissions.map((a, idx) => ({
    id: a.id || `ADM-${101 + idx}`,
    ...a,
    department: a.department || deptMap[a.ward] || 'General Medicine',
    room: a.room || `R-${200 + idx + 1}`,
  }));
}

function normalizeInitialBilling() {
  return initialBillingRows.map((b) => {
    const total = parseAmount(b.total);
    const insurance = parseAmount(b.insurance);
    const balance = parseAmount(b.balance);
    return {
      ...b,
      dueDate: b.dueDate || 'Sep 25, 2026',
      consultationCharge: b.consultationCharge ?? Math.round(total * 0.25),
      roomCharge: b.roomCharge ?? Math.round(total * 0.35),
      medicineCharge: b.medicineCharge ?? Math.round(total * 0.2),
      labCharge: b.labCharge ?? Math.round(total * 0.15),
      otherCharge: b.otherCharge ?? Math.max(0, total - (Math.round(total * 0.25) + Math.round(total * 0.35) + Math.round(total * 0.2) + Math.round(total * 0.15))),
      taxPercent: b.taxPercent ?? 0,
      discount: b.discount ?? 0,
      total,
      insurance,
      balance,
    };
  });
}

function normalizeInitialPharmacy() {
  return initialPharmacyRows.map((row, idx) => ({
    ...row,
    batchNumber: row.batchNumber || `BCH-26${String(idx + 11)}`,
    price: parseAmount(row.price),
  }));
}

function normalizeInitialLab() {
  const categoryMap = {
    'HbA1c Panel': 'Biochemistry',
    'Complete Blood Count': 'Hematology',
    'Abdominal Ultrasound': 'Radiology',
    'ECG + Holter Monitor': 'Cardiology',
    'Lipid Profile': 'Biochemistry',
    'MRI Brain': 'Radiology',
  };
  return initialLabRows.map((row) => ({
    ...row,
    category: row.category || categoryMap[row.test] || 'Pathology',
    sampleDate: row.sampleDate || row.date,
    priority: row.priority || (row.status === 'Pending' ? 'Urgent' : 'Routine'),
    notes: row.notes || '',
  }));
}

function buildDefaultState() {
  return {
    patients: normalizeInitialPatients(),
    doctors: normalizeInitialDoctors(),
    appointments: normalizeInitialAppointments(),
    admissions: normalizeInitialAdmissions(),
    invoices: normalizeInitialBilling(),
    pharmacy: normalizeInitialPharmacy(),
    labRequests: normalizeInitialLab(),
    settings: DEFAULT_SETTINGS,
    readNotificationIds: [],
    activityLog: [],
    currentUser: {
      role: 'Administrator',
      isLoggedIn: false,
    },
  };
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultState();
    const parsed = JSON.parse(raw);
    const defaults = buildDefaultState();
    return {
      ...defaults,
      ...parsed,
      settings: {
        ...defaults.settings,
        ...(parsed.settings || {}),
        hospital: { ...defaults.settings.hospital, ...(parsed.settings?.hospital || {}) },
        profile: { ...defaults.settings.profile, ...(parsed.settings?.profile || {}) },
        preferences: { ...defaults.settings.preferences, ...(parsed.settings?.preferences || {}) },
        security: { ...defaults.settings.security, ...(parsed.settings?.security || {}) },
      },
      currentUser: {
        ...defaults.currentUser,
        ...(parsed.currentUser || {}),
      },
      readNotificationIds: Array.isArray(parsed.readNotificationIds) ? parsed.readNotificationIds : [],
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
    };
  } catch {
    return buildDefaultState();
  }
}

const HospitalContext = createContext(null);

export function HospitalProvider({ children }) {
  const [state, setState] = useState(loadSavedState);
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [toast, setToast] = useState(null);
  const [focusedRecord, setFocusedRecord] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in restricted environments.
    }
  }, [state]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const role = state.currentUser.role || 'Administrator';
  const permissions = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.Administrator;

  const navigateTo = useCallback((page, focus = null) => {
    const target = permissions.pages.includes(page) ? page : 'Dashboard';
    setActiveNav(target);
    setFocusedRecord(focus);
  }, [permissions.pages]);

  const appendActivity = useCallback((entry) => {
    setState((prev) => ({
      ...prev,
      activityLog: [
        {
          id: `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: 'Just now',
          ...entry,
        },
        ...prev.activityLog,
      ].slice(0, 20),
    }));
  }, []);

  const login = useCallback((selectedRole = 'Administrator') => {
    const validRole = ROLE_PERMISSIONS[selectedRole] ? selectedRole : 'Administrator';
    setState((prev) => ({
      ...prev,
      currentUser: { role: validRole, isLoggedIn: true },
    }));
    setActiveNav('Dashboard');
  }, []);

  const logout = useCallback(() => {
    setState((prev) => ({
      ...prev,
      currentUser: { ...prev.currentUser, isLoggedIn: false },
    }));
    setActiveNav('Dashboard');
    setFocusedRecord(null);
  }, []);

  // --- Patients CRUD ---
  const addPatient = useCallback((data) => {
    const id = data.id?.trim() || nextSequentialId(state.patients, 'id', 'P-', 1, 3);
    const created = {
      ...data,
      id,
      initials: getInitials(data.name),
    };
    setState((prev) => ({
      ...prev,
      patients: [created, ...prev.patients],
    }));
    appendActivity({
      title: 'New Patient Registered',
      description: `${data.name} (${data.condition}) assigned to ${data.doctor}`,
      page: 'Patients',
      severity: data.status === 'Critical' ? 'danger' : 'info',
    });
    showToast(`Patient ${data.name} saved.`);
    return created;
  }, [state.patients, appendActivity, showToast]);

  const updatePatient = useCallback((id, updates) => {
    setState((prev) => ({
      ...prev,
      patients: prev.patients.map((p) =>
        p.id === id ? { ...p, ...updates, initials: getInitials(updates.name || p.name) } : p
      ),
    }));
    showToast('Patient record updated.');
  }, [showToast]);

  const deletePatient = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      patients: prev.patients.filter((p) => p.id !== id),
    }));
    showToast('Patient record deleted.', 'info');
  }, [showToast]);

  // --- Doctors CRUD ---
  const addDoctor = useCallback((data) => {
    setState((prev) => {
      const id = data.id?.trim() || nextSequentialId(prev.doctors, 'id', 'DOC-', 1, 3);
      const nextDoc = {
        ...data,
        id,
        initials: getInitials(data.name),
        patients: data.patients || '0',
        rating: data.rating || '4.8',
      };
      return {
        ...prev,
        doctors: [nextDoc, ...prev.doctors],
      };
    });
    appendActivity({
      title: 'Doctor Added',
      description: `${data.name} (${data.specialty}) joined directory`,
      page: 'Doctors',
      severity: 'info',
    });
    showToast(`${data.name} added to directory.`);
  }, [appendActivity, showToast]);

  const updateDoctor = useCallback((id, updates) => {
    setState((prev) => ({
      ...prev,
      doctors: prev.doctors.map((d) =>
        d.id === id ? { ...d, ...updates, initials: getInitials(updates.name || d.name) } : d
      ),
    }));
    showToast('Doctor profile updated.');
  }, [showToast]);

  const deleteDoctor = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      doctors: prev.doctors.filter((d) => d.id !== id),
    }));
    showToast('Doctor removed from directory.', 'info');
  }, [showToast]);

  // --- Appointments CRUD ---
  const bookAppointment = useCallback((data) => {
    const doc = state.doctors.find((d) => d.name === data.doctor);
    if (doc && doc.status === 'On Leave') {
      const error = `${doc.name} is currently On Leave. Choose another doctor.`;
      showToast(error, 'error');
      return { ok: false, error };
    }
    const conflict = state.appointments.find(
      (a) =>
        a.doctor === data.doctor &&
        a.date === data.date &&
        a.time === data.time &&
        a.status !== 'Cancelled'
    );
    if (conflict) {
      const error = `${data.doctor} already has an appointment at ${data.time} on ${data.date}.`;
      showToast(error, 'error');
      return { ok: false, error };
    }

    const id = data.id?.trim() || nextSequentialId(state.appointments, 'id', 'APT-', 201, 3);
    const nextApt = { ...data, id };
    setState((prev) => ({
      ...prev,
      appointments: [nextApt, ...prev.appointments],
    }));
    appendActivity({
      title: 'Appointment Booked',
      description: `${data.patient} with ${data.doctor} on ${data.date} at ${data.time}`,
      page: 'Appointments',
      severity: 'info',
    });
    showToast('Appointment booked successfully.');
    return { ok: true, appointment: nextApt };
  }, [state.doctors, state.appointments, appendActivity, showToast]);

  const updateAppointment = useCallback((id, updates) => {
    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    }));
    if (updates.status === 'Cancelled') {
      appendActivity({
        title: 'Appointment Cancelled',
        description: `Appointment ${id} was cancelled`,
        page: 'Appointments',
        severity: 'warning',
      });
    }
    showToast('Appointment updated.');
  }, [appendActivity, showToast]);

  // --- Admissions CRUD ---
  const admitPatient = useCallback((data) => {
    setState((prev) => {
      const id = data.id?.trim() || nextSequentialId(prev.admissions, 'id', 'ADM-', 101, 3);
      const nextAdm = {
        ...data,
        id,
        days: data.days || '1',
      };
      return {
        ...prev,
        admissions: [nextAdm, ...prev.admissions],
      };
    });
    appendActivity({
      title: 'New Patient Admission',
      description: `${data.patient} admitted to ${data.ward} (Bed ${data.bed})`,
      page: 'Admissions',
      severity: data.status === 'Critical' ? 'danger' : 'info',
    });
    showToast(`${data.patient} admitted to ${data.ward}.`);
  }, [appendActivity, showToast]);

  const updateAdmission = useCallback((id, updates) => {
    setState((prev) => ({
      ...prev,
      admissions: prev.admissions.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    }));
    showToast(updates.status === 'Discharged' ? 'Patient discharged.' : 'Admission updated.');
  }, [showToast]);

  // --- Billing / Invoices CRUD ---
  const createInvoice = useCallback((data) => {
    setState((prev) => {
      const invoice = data.invoice?.trim() || nextSequentialId(prev.invoices, 'invoice', 'INV-', 1041, 4);
      const nextInv = { ...data, invoice };
      return {
        ...prev,
        invoices: [nextInv, ...prev.invoices],
      };
    });
    appendActivity({
      title: 'New Invoice Created',
      description: `Invoice for ${data.patient} — ${formatINR(data.total)} (${data.status})`,
      page: 'Billing',
      severity: data.status === 'Pending' ? 'warning' : 'info',
    });
    showToast('Invoice saved.');
  }, [appendActivity, showToast]);

  const updateInvoice = useCallback((invoiceId, updates) => {
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) =>
        inv.invoice === invoiceId ? { ...inv, ...updates } : inv
      ),
    }));
    showToast(`Invoice ${invoiceId} updated.`);
  }, [showToast]);

  // --- Pharmacy CRUD ---
  const addDrug = useCallback((data) => {
    setState((prev) => {
      const id = data.id?.trim() || nextSequentialId(prev.pharmacy, 'id', 'MED-', 1, 2);
      const nextDrug = { ...data, id };
      return {
        ...prev,
        pharmacy: [nextDrug, ...prev.pharmacy],
      };
    });
    appendActivity({
      title: 'Pharmacy Inventory Updated',
      description: `${data.name} added (${data.stock} units at ${formatINR(data.price, { forceDecimals: true })})`,
      page: 'Pharmacy',
      severity: Number(data.stock) <= Number(data.reorder) ? 'warning' : 'info',
    });
    showToast(`${data.name} added to inventory.`);
  }, [appendActivity, showToast]);

  const updateDrug = useCallback((id, updates) => {
    setState((prev) => ({
      ...prev,
      pharmacy: prev.pharmacy.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    }));
    showToast('Drug record updated.');
  }, [showToast]);

  const deleteDrug = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      pharmacy: prev.pharmacy.filter((d) => d.id !== id),
    }));
    showToast('Drug deleted from inventory.', 'info');
  }, [showToast]);

  // --- Laboratory CRUD ---
  const addLabRequest = useCallback((data) => {
    setState((prev) => {
      const id = data.id?.trim() || nextSequentialId(prev.labRequests, 'id', 'LAB-', 501, 3);
      const nextLab = {
        ...data,
        id,
        result: data.result || '-',
      };
      return {
        ...prev,
        labRequests: [nextLab, ...prev.labRequests],
      };
    });
    appendActivity({
      title: 'New Laboratory Request',
      description: `${data.test} requested for ${data.patient}`,
      page: 'Laboratory',
      severity: data.status === 'Pending' ? 'warning' : 'info',
    });
    showToast(`Lab request for ${data.patient} created.`);
  }, [appendActivity, showToast]);

  const updateLabRequest = useCallback((id, updates) => {
    setState((prev) => ({
      ...prev,
      labRequests: prev.labRequests.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    }));
    showToast(`Lab request ${id} updated.`);
  }, [showToast]);

  // --- Settings ---
  const updateSettings = useCallback((section, updates) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        [section]: {
          ...prev.settings[section],
          ...updates,
        },
      },
    }));
    showToast('Settings saved.');
  }, [showToast]);

  // --- Live Ward Occupancy computed from baseline + live admissions changes ---
  const wardOccupancy = useMemo(() => {
    const baseCounts = initialAdmissions.reduce((acc, a) => {
      acc[a.ward] = (acc[a.ward] || 0) + 1;
      return acc;
    }, {});
    const liveCounts = state.admissions.reduce((acc, a) => {
      if (a.status !== 'Discharged') {
        acc[a.ward] = (acc[a.ward] || 0) + 1;
      }
      return acc;
    }, {});

    return initialWardOccupancy.map((w) => {
      const delta = (liveCounts[w.label] || 0) - (baseCounts[w.label] || 0);
      const current = Math.max(0, Math.min(w.total, w.current + delta));
      return { ...w, current };
    });
  }, [state.admissions]);

  // --- Live Dashboard Stats anchored to initial baselines + live record deltas ---
  const dashboardStats = useMemo(() => {
    const basePatientsTotal = parseAmount(initialDashboardStats[0].value);
    const baseDoctorsActive = parseAmount(initialDashboardStats[1].value);
    const baseAppointmentsToday = parseAmount(initialDashboardStats[2].value);
    const baseRevenue = parseAmount(initialDashboardStats[3].value);

    const initialTotalBilled = initialBillingRows.reduce((s, r) => s + parseAmount(r.total), 0);
    const liveTotalBilled = state.invoices.reduce((s, r) => s + parseAmount(r.total), 0);

    const initialOnLeave = initialDoctors.filter((d) => d.status === 'On Leave').length;
    const liveOnLeave = state.doctors.filter((d) => d.status === 'On Leave').length;
    const liveAvailable = Math.max(0, baseDoctorsActive + (state.doctors.length - initialDoctors.length) - (liveOnLeave - initialOnLeave));

    const pendingApts = state.appointments.filter((a) => a.status === 'Scheduled' || a.status === 'In Progress').length;
    const basePendingApts = initialAppointments.filter((a) => a.status === 'Scheduled' || a.status === 'In Progress').length;
    const displayPending = Math.max(0, 14 + (pendingApts - basePendingApts));

    const totalPatientsValue = Math.max(0, basePatientsTotal + (state.patients.length - initialPatientRows.length));
    const totalAptsValue = Math.max(0, baseAppointmentsToday + (state.appointments.filter((a) => a.status !== 'Cancelled').length - initialAppointments.length));
    const totalRevenueValue = Math.max(0, baseRevenue + (liveTotalBilled - initialTotalBilled));

    return [
      {
        label: 'TOTAL PATIENTS',
        value: totalPatientsValue.toLocaleString('en-IN'),
        trend: `+${18 + Math.max(0, state.patients.length - initialPatientRows.length)} this week`,
        accent: 'blue',
        targetPage: 'Patients',
      },
      {
        label: 'ACTIVE DOCTORS',
        value: String(liveAvailable),
        trend: `${liveOnLeave} on leave`,
        accent: 'purple',
        targetPage: 'Doctors',
      },
      {
        label: "TODAY'S APPOINTMENTS",
        value: String(totalAptsValue),
        trend: `${displayPending} pending`,
        accent: 'orange',
        targetPage: 'Appointments',
      },
      {
        label: 'MONTHLY REVENUE',
        value: formatINR(totalRevenueValue),
        trend: '+12% vs last month',
        accent: 'green',
        targetPage: 'Billing',
      },
    ];
  }, [state.patients.length, state.doctors, state.appointments, state.invoices]);

  // --- Live Recent Patients ---
  const recentPatients = useMemo(() => {
    return state.patients.slice(0, 4).map((p) => ({
      id: p.id,
      initials: p.initials || getInitials(p.name),
      name: p.name,
      condition: p.condition,
      doctor: p.doctor,
      date: p.admitted,
      status: p.status,
    }));
  }, [state.patients]);

  // --- Live Alerts (Dashboard & Notifications) ---
  const liveAlerts = useMemo(() => {
    const items = [];
    const lowStock = state.pharmacy.filter((d) => Number(d.stock) <= Number(d.reorder));
    lowStock.forEach((d) => {
      items.push({
        type: 'warning',
        text: `${d.name} — low stock (${d.stock} units)`,
        targetPage: 'Pharmacy',
      });
    });

    const criticalPatients = state.admissions.filter((a) => a.status === 'Critical');
    if (criticalPatients.length > 0) {
      items.push({
        type: 'danger',
        text: `${criticalPatients[0].patient} — critical vitals`,
        targetPage: 'Admissions',
      });
    }

    const pendingLabs = state.labRequests.filter((l) => l.status === 'Pending' || l.status === 'Processing');
    if (pendingLabs.length > 0) {
      items.push({
        type: 'info',
        text: `${pendingLabs.length} lab reports awaiting review`,
        targetPage: 'Laboratory',
      });
    }

    return items.length > 0 ? items.slice(0, 4) : initialAlerts.map((a) => ({ ...a, targetPage: 'Dashboard' }));
  }, [state.pharmacy, state.admissions, state.labRequests]);

  // --- Live Notifications generated from actual state & activity log ---
  const notifications = useMemo(() => {
    const list = [];
    const prefs = state.settings.preferences;

    state.activityLog.forEach((act) => {
      list.push({
        id: act.id,
        title: act.title,
        description: act.description,
        time: act.timestamp,
        page: act.page,
        severity: act.severity || 'info',
      });
    });

    if (prefs.notifyLowStock) {
      state.pharmacy
        .filter((d) => Number(d.stock) <= Number(d.reorder))
        .forEach((d) => {
          list.push({
            id: `notif-stock-${d.id}`,
            title: 'Low Pharmacy Stock',
            description: `${d.name} has ${d.stock} units left (reorder point ${d.reorder})`,
            time: 'Inventory monitor',
            page: 'Pharmacy',
            severity: 'warning',
          });
        });

      state.pharmacy
        .filter((d) => /2026/.test(String(d.expiry)) && /(Sep|Oct|Nov|Dec|\b2026-09|\b2026-10|\b2026-11|\b2026-12)/i.test(String(d.expiry)))
        .forEach((d) => {
          list.push({
            id: `notif-exp-${d.id}`,
            title: 'Expiring Medicine Alert',
            description: `${d.name} (${d.id}) expires ${d.expiry}`,
            time: 'Expiry watch',
            page: 'Pharmacy',
            severity: 'warning',
          });
        });
    }

    if (prefs.notifyPendingPayments) {
      state.invoices
        .filter((inv) => inv.status === 'Pending' || inv.status === 'Partial')
        .forEach((inv) => {
          list.push({
            id: `notif-inv-${inv.invoice}`,
            title: `${inv.status} Payment Due`,
            description: `${inv.invoice} for ${inv.patient} — ${formatINR(inv.balance)} outstanding`,
            time: inv.date,
            page: 'Billing',
            severity: inv.status === 'Pending' ? 'danger' : 'warning',
          });
        });
    }

    if (prefs.notifyPendingLabs) {
      state.labRequests
        .filter((lab) => lab.status === 'Pending')
        .forEach((lab) => {
          list.push({
            id: `notif-lab-${lab.id}`,
            title: 'Pending Laboratory Request',
            description: `${lab.test} for ${lab.patient} (${lab.id})`,
            time: lab.date,
            page: 'Laboratory',
            severity: 'info',
          });
        });
    }

    if (prefs.notifyAppointments) {
      state.appointments
        .filter((apt) => apt.status === 'Confirmed' || apt.status === 'In Progress')
        .slice(0, 3)
        .forEach((apt) => {
          list.push({
            id: `notif-apt-${apt.id}`,
            title: 'Upcoming Appointment',
            description: `${apt.patient} with ${apt.doctor} at ${apt.time}`,
            time: apt.date,
            page: 'Appointments',
            severity: 'info',
          });
        });
    }

    state.admissions
      .filter((adm) => adm.status === 'Critical')
      .forEach((adm) => {
        list.push({
          id: `notif-crit-${adm.id}`,
          title: 'Critical Inpatient Alert',
          description: `${adm.patient} in ${adm.ward} (Bed ${adm.bed}) — ${adm.condition}`,
          time: adm.admitted,
          page: 'Admissions',
          severity: 'danger',
        });
      });

    return list.map((item) => ({
      ...item,
      read: state.readNotificationIds.includes(item.id),
    }));
  }, [
    state.activityLog,
    state.pharmacy,
    state.invoices,
    state.labRequests,
    state.appointments,
    state.admissions,
    state.settings.preferences,
    state.readNotificationIds,
  ]);

  const markNotificationRead = useCallback((id) => {
    setState((prev) => {
      if (prev.readNotificationIds.includes(id)) return prev;
      return {
        ...prev,
        readNotificationIds: [...prev.readNotificationIds, id],
      };
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      readNotificationIds: notifications.map((n) => n.id),
    }));
    showToast('All notifications marked as read.', 'info');
  }, [notifications, showToast]);

  const value = useMemo(
    () => ({
      ...state,
      role,
      permissions,
      activeNav,
      setActiveNav,
      navigateTo,
      focusedRecord,
      setFocusedRecord,
      toast,
      showToast,
      login,
      logout,
      addPatient,
      updatePatient,
      deletePatient,
      addDoctor,
      updateDoctor,
      deleteDoctor,
      bookAppointment,
      updateAppointment,
      admitPatient,
      updateAdmission,
      createInvoice,
      updateInvoice,
      addDrug,
      updateDrug,
      deleteDrug,
      addLabRequest,
      updateLabRequest,
      updateSettings,
      wardOccupancy,
      dashboardStats,
      recentPatients,
      liveAlerts,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      state,
      role,
      permissions,
      activeNav,
      navigateTo,
      focusedRecord,
      toast,
      showToast,
      login,
      logout,
      addPatient,
      updatePatient,
      deletePatient,
      addDoctor,
      updateDoctor,
      deleteDoctor,
      bookAppointment,
      updateAppointment,
      admitPatient,
      updateAdmission,
      createInvoice,
      updateInvoice,
      addDrug,
      updateDrug,
      deleteDrug,
      addLabRequest,
      updateLabRequest,
      updateSettings,
      wardOccupancy,
      dashboardStats,
      recentPatients,
      liveAlerts,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  );

  return <HospitalContext.Provider value={value}>{children}</HospitalContext.Provider>;
}

export function useHospital() {
  const ctx = useContext(HospitalContext);
  if (!ctx) {
    throw new Error('useHospital must be used inside HospitalProvider');
  }
  return ctx;
}
