import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  patientRows as initialPatientRows,
  doctors as initialDoctors,
  staffMembers as initialStaffMembers,
  appointments as initialAppointments,
  admissions as initialAdmissions,
  billingRows as initialBillingRows,
  pharmacyRows as initialPharmacyRows,
  labRows as initialLabRows,
  wardOccupancy as initialWardOccupancy,
  alerts as initialAlerts,
  dashboardStats as initialDashboardStats,
  appointmentTimeSlots,
  initialPrescriptions,
  initialMedicalHistory,
  initialVitals,
  initialPatientDocuments,
} from '../data/mockData';
import { formatINR, parseAmount } from '../utils/currency';
import { getInitials, nextSequentialId } from '../utils/formatters';

const STORAGE_KEY = 'medireach_hms_state_v2';

function hashPassword(plain) {
  const text = String(plain || '');
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `h_${(h >>> 0).toString(16)}`;
}

const DEFAULT_PASS_HASH = hashPassword('Medix@2026');
const MASKED_ADMIN_HASH = hashPassword('••••••••');

export const ROLE_PERMISSIONS = {
  Administrator: {
    pages: ['Dashboard', 'Patients', 'Doctors', 'Appointments', 'Admissions', 'Billing', 'Pharmacy', 'Laboratory', 'Staff', 'Reports', 'Settings'],
    canViewMedicalNotes: true,
    canEditMedicalNotes: true,
    canPrescribe: true,
    canRequestLab: true,
    canUpdateLabStatus: true,
    canManageDoctors: true,
    canScheduleAppointments: true,
    canManagePatients: true,
    canDeletePatients: true,
    canManageAdmissions: true,
    canAccessBilling: true,
    canCreateInvoices: true,
    canEditInvoices: true,
    canManagePharmacy: true,
    canDeletePharmacy: true,
    canManageStaff: true,
    canDeleteStaff: true,
    canExportReports: true,
    canEditHospitalSettings: true,
    canEditSecurity: true,
  },
  Doctor: {
    pages: ['Dashboard', 'Patients', 'Appointments', 'Laboratory'],
    canViewMedicalNotes: true,
    canEditMedicalNotes: true,
    canPrescribe: true,
    canRequestLab: true,
    canUpdateLabStatus: false,
    canManageDoctors: false,
    canScheduleAppointments: true,
    canManagePatients: false,
    canDeletePatients: false,
    canManageAdmissions: false,
    canAccessBilling: false,
    canCreateInvoices: false,
    canEditInvoices: false,
    canManagePharmacy: false,
    canDeletePharmacy: false,
    canManageStaff: false,
    canDeleteStaff: false,
    canExportReports: false,
    canEditHospitalSettings: false,
    canEditSecurity: false,
  },
  Receptionist: {
    pages: ['Dashboard', 'Patients', 'Doctors', 'Appointments', 'Admissions'],
    canViewMedicalNotes: false,
    canEditMedicalNotes: false,
    canPrescribe: false,
    canRequestLab: false,
    canUpdateLabStatus: false,
    canManageDoctors: false,
    canScheduleAppointments: true,
    canManagePatients: true,
    canDeletePatients: false,
    canManageAdmissions: true,
    canAccessBilling: false,
    canCreateInvoices: false,
    canEditInvoices: false,
    canManagePharmacy: false,
    canDeletePharmacy: false,
    canManageStaff: false,
    canDeleteStaff: false,
    canExportReports: false,
    canEditHospitalSettings: false,
    canEditSecurity: false,
  },
  Laboratory: {
    pages: ['Dashboard', 'Laboratory'],
    canViewMedicalNotes: false,
    canEditMedicalNotes: false,
    canPrescribe: false,
    canRequestLab: false,
    canUpdateLabStatus: true,
    canManageDoctors: false,
    canScheduleAppointments: false,
    canManagePatients: false,
    canDeletePatients: false,
    canManageAdmissions: false,
    canAccessBilling: false,
    canCreateInvoices: false,
    canEditInvoices: false,
    canManagePharmacy: false,
    canDeletePharmacy: false,
    canManageStaff: false,
    canDeleteStaff: false,
    canExportReports: false,
    canEditHospitalSettings: false,
    canEditSecurity: false,
  },
  Nursing: {
    pages: ['Dashboard', 'Admissions', 'Patients'],
    canViewMedicalNotes: true,
    canEditMedicalNotes: false,
    canPrescribe: false,
    canRequestLab: false,
    canUpdateLabStatus: false,
    canManageDoctors: false,
    canScheduleAppointments: false,
    canManagePatients: false,
    canDeletePatients: false,
    canManageAdmissions: true,
    canAccessBilling: false,
    canCreateInvoices: false,
    canEditInvoices: false,
    canManagePharmacy: false,
    canDeletePharmacy: false,
    canManageStaff: false,
    canDeleteStaff: false,
    canExportReports: false,
    canEditHospitalSettings: false,
    canEditSecurity: false,
  },
  Billing: {
    pages: ['Dashboard', 'Billing', 'Reports'],
    canViewMedicalNotes: false,
    canEditMedicalNotes: false,
    canPrescribe: false,
    canRequestLab: false,
    canUpdateLabStatus: false,
    canManageDoctors: false,
    canScheduleAppointments: false,
    canManagePatients: false,
    canDeletePatients: false,
    canManageAdmissions: false,
    canAccessBilling: true,
    canCreateInvoices: true,
    canEditInvoices: true,
    canManagePharmacy: false,
    canDeletePharmacy: false,
    canManageStaff: false,
    canDeleteStaff: false,
    canExportReports: true,
    canEditHospitalSettings: false,
    canEditSecurity: false,
  },
  HR: {
    pages: ['Dashboard', 'Staff', 'Doctors'],
    canViewMedicalNotes: false,
    canEditMedicalNotes: false,
    canPrescribe: false,
    canRequestLab: false,
    canUpdateLabStatus: false,
    canManageDoctors: false,
    canScheduleAppointments: false,
    canManagePatients: false,
    canDeletePatients: false,
    canManageAdmissions: false,
    canAccessBilling: false,
    canCreateInvoices: false,
    canEditInvoices: false,
    canManagePharmacy: false,
    canDeletePharmacy: false,
    canManageStaff: true,
    canDeleteStaff: true,
    canExportReports: false,
    canEditHospitalSettings: false,
    canEditSecurity: false,
  },
  Pharmacy: {
    pages: ['Dashboard', 'Pharmacy', 'Reports'],
    canViewMedicalNotes: false,
    canEditMedicalNotes: false,
    canPrescribe: false,
    canRequestLab: false,
    canUpdateLabStatus: false,
    canManageDoctors: false,
    canScheduleAppointments: false,
    canManagePatients: false,
    canDeletePatients: false,
    canManageAdmissions: false,
    canAccessBilling: false,
    canCreateInvoices: false,
    canEditInvoices: false,
    canManagePharmacy: true,
    canDeletePharmacy: false,
    canManageStaff: false,
    canDeleteStaff: false,
    canExportReports: true,
    canEditHospitalSettings: false,
    canEditSecurity: false,
  },
  Housekeeping: {
    pages: ['Dashboard'],
    canViewMedicalNotes: false,
    canEditMedicalNotes: false,
    canPrescribe: false,
    canRequestLab: false,
    canUpdateLabStatus: false,
    canManageDoctors: false,
    canScheduleAppointments: false,
    canManagePatients: false,
    canDeletePatients: false,
    canManageAdmissions: false,
    canAccessBilling: false,
    canCreateInvoices: false,
    canEditInvoices: false,
    canManagePharmacy: false,
    canDeletePharmacy: false,
    canManageStaff: false,
    canDeleteStaff: false,
    canExportReports: false,
    canEditHospitalSettings: false,
    canEditSecurity: false,
  },
  Security: {
    pages: ['Dashboard'],
    canViewMedicalNotes: false,
    canEditMedicalNotes: false,
    canPrescribe: false,
    canRequestLab: false,
    canUpdateLabStatus: false,
    canManageDoctors: false,
    canScheduleAppointments: false,
    canManagePatients: false,
    canDeletePatients: false,
    canManageAdmissions: false,
    canAccessBilling: false,
    canCreateInvoices: false,
    canEditInvoices: false,
    canManagePharmacy: false,
    canDeletePharmacy: false,
    canManageStaff: false,
    canDeleteStaff: false,
    canExportReports: false,
    canEditHospitalSettings: false,
    canEditSecurity: false,
  },
};

export function resolveStaffRole(designation, department) {
  const d = String(designation || '').toLowerCase();
  const dept = String(department || '').toLowerCase();
  if (d.includes('administrator')) return 'Administrator';
  if (d.includes('reception') || d.includes('front desk') || d.includes('office') || d.includes('administrative officer') || dept === 'reception') return 'Receptionist';
  if (d.includes('nurse') || dept === 'nursing') return 'Nursing';
  if (d.includes('lab')) return 'Laboratory';
  if (d.includes('billing') || d.includes('accountant') || d.includes('cashier') || dept === 'finance') return 'Billing';
  if (d.includes('hr') || dept === 'human resources') return 'HR';
  if (d.includes('pharmacy')) return 'Pharmacy';
  if (d.includes('cleaner') || d.includes('housekeeping') || d.includes('ward assistant') || d.includes('maintenance') || dept === 'hospital operations') return 'Housekeeping';
  if (d.includes('security')) return 'Security';
  return 'Receptionist';
}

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
    department: d.department || d.specialty,
    workingHours: d.workingHours || '09:00 AM - 05:00 PM',
    leaveStatus: d.leaveStatus || (d.status === 'On Leave' ? 'On Leave' : 'Active'),
    leaveNote: d.leaveNote || '',
    loginStatus: d.loginStatus || 'Active',
  }));
}

function normalizeInitialStaff() {
  return initialStaffMembers.map((s) => ({
    ...s,
    initials: s.initials || getInitials(s.name),
    photo: s.photo || '',
    roleKey: s.roleKey || resolveStaffRole(s.designation, s.department),
  }));
}

function normalizeInitialAppointments() {
  return initialAppointments.map((a) => ({
    ...a,
    department: a.department || 'General Medicine',
    reason: a.reason || `${a.type} review with ${a.doctor}`,
  }));
}

function normalizeInitialAdmissions() {
  const deptMap = {
    General: 'General Medicine',
    ICU: 'Critical Care',
    Pediatrics: 'Pediatrics',
    Surgery: 'General Surgery',
  };
  return initialAdmissions.map((a, idx) => ({
    id: a.id || `ADM-${101 + idx}`,
    ...a,
    admissionCategory: a.admissionCategory || (a.ward === 'ICU' ? 'ICU' : 'General Ward'),
    department: a.department || deptMap[a.ward] || 'General Medicine',
    room: a.room || `R-${200 + idx + 1}`,
    dischargeDate: a.dischargeDate || '',
    dischargeNotes: a.dischargeNotes || '',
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
    status: row.status === 'Scheduled' ? 'Sample Collected' : row.status,
    category: row.category || categoryMap[row.test] || 'Pathology',
    sampleDate: row.sampleDate || row.date,
    priority: row.priority || (row.status === 'Pending' ? 'Urgent' : 'Routine'),
    notes: row.notes || '',
    reportFile: row.reportFile || '',
  }));
}

function buildInitialAccounts(doctorsList, staffList) {
  const accounts = [
    {
      id: 'ACC-ADMIN',
      name: 'James Dawson',
      email: 'admin@medixhospital.com',
      role: 'Administrator',
      department: 'Administration',
      designation: 'Hospital Administrator',
      linkedType: 'admin',
      linkedId: 'ADMIN-001',
      status: 'Active',
      passwordHash: DEFAULT_PASS_HASH,
    },
  ];

  doctorsList.forEach((doc) => {
    accounts.push({
      id: `ACC-${doc.id}`,
      name: doc.name,
      email: doc.email,
      role: 'Doctor',
      department: doc.department,
      designation: doc.specialty,
      linkedType: 'doctor',
      linkedId: doc.id,
      status: doc.loginStatus || 'Active',
      passwordHash: DEFAULT_PASS_HASH,
    });
  });

  staffList.forEach((stf) => {
    accounts.push({
      id: `ACC-${stf.id}`,
      name: stf.name,
      email: stf.email,
      role: stf.roleKey || resolveStaffRole(stf.designation, stf.department),
      department: stf.department,
      designation: stf.designation,
      assignedWard: stf.assignedWard || '',
      linkedType: 'staff',
      linkedId: stf.id,
      status: stf.loginStatus || 'Active',
      passwordHash: DEFAULT_PASS_HASH,
    });
  });

  return accounts;
}

function buildDefaultState() {
  const docs = normalizeInitialDoctors();
  const staff = normalizeInitialStaff();
  return {
    patients: normalizeInitialPatients(),
    doctors: docs,
    staff,
    accounts: buildInitialAccounts(docs, staff),
    appointments: normalizeInitialAppointments(),
    admissions: normalizeInitialAdmissions(),
    invoices: normalizeInitialBilling(),
    pharmacy: normalizeInitialPharmacy(),
    labRequests: normalizeInitialLab(),
    prescriptions: initialPrescriptions,
    medicalHistory: initialMedicalHistory,
    vitals: initialVitals,
    patientDocuments: initialPatientDocuments,
    settings: DEFAULT_SETTINGS,
    readNotificationIds: [],
    activityLog: [],
    currentUser: {
      id: 'ACC-ADMIN',
      name: 'James Dawson',
      email: 'admin@medixhospital.com',
      role: 'Administrator',
      department: 'Administration',
      designation: 'Hospital Administrator',
      assignedWard: '',
      linkedId: 'ADMIN-001',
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

function parseWorkingDayRange(daysText) {
  const order = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const match = String(daysText || '').match(/(Sun|Mon|Tue|Wed|Thu|Fri|Sat)\s*-\s*(Sun|Mon|Tue|Wed|Thu|Fri|Sat)/i);
  if (!match) return new Set(order);
  const start = order.findIndex((d) => d.toLowerCase() === match[1].toLowerCase());
  const end = order.findIndex((d) => d.toLowerCase() === match[2].toLowerCase());
  if (start === -1 || end === -1) return new Set(order);
  const allowed = new Set();
  let cur = start;
  for (let i = 0; i < 7; i += 1) {
    allowed.add(order[cur]);
    if (cur === end) break;
    cur = (cur + 1) % 7;
  }
  return allowed;
}

function categoryToWardBucket(categoryOrWard) {
  const s = String(categoryOrWard || '').toLowerCase();
  if (s.includes('icu')) return 'ICU';
  if (s.includes('pediatric')) return 'Pediatrics';
  if (s.includes('surgery')) return 'Surgery';
  return 'General';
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
      // Ignore storage errors in restricted environments.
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

  const currentUser = state.currentUser;
  const role = currentUser.role || 'Administrator';
  const permissions = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.Receptionist;

  // Enforce route/page guard at context level
  useEffect(() => {
    if (currentUser.isLoggedIn && !permissions.pages.includes(activeNav)) {
      setActiveNav('Dashboard');
    }
  }, [currentUser.isLoggedIn, permissions.pages, activeNav]);

  const navigateTo = useCallback((page, focus = null) => {
    if (!permissions.pages.includes(page)) {
      showToast(`Access restricted: ${role} cannot access ${page}.`, 'error');
      setActiveNav('Dashboard');
      return;
    }
    setActiveNav(page);
    setFocusedRecord(focus);
  }, [permissions.pages, role, showToast]);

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

  // Secure login against individual user accounts
  const authenticate = useCallback(({ email, password, accountId }) => {
    const target = accountId
      ? state.accounts.find((a) => a.id === accountId)
      : state.accounts.find((a) => a.email.toLowerCase() === String(email || '').trim().toLowerCase());

    if (!target) {
      return { ok: false, error: 'No account found with that email address.' };
    }
    if (target.status !== 'Active') {
      return { ok: false, error: 'This login account is currently deactivated. Contact an Administrator.' };
    }

    const inputHash = hashPassword(password);
    const isAdminMaskedDefault =
      target.role === 'Administrator' &&
      target.passwordHash === DEFAULT_PASS_HASH &&
      inputHash === MASKED_ADMIN_HASH;

    if (!accountId && inputHash !== target.passwordHash && !isAdminMaskedDefault) {
      return { ok: false, error: 'Invalid password. Use your account password or Reset Password.' };
    }

    setState((prev) => ({
      ...prev,
      currentUser: {
        id: target.id,
        name: target.name,
        email: target.email,
        role: target.role,
        department: target.department,
        designation: target.designation,
        assignedWard: target.assignedWard || '',
        linkedId: target.linkedId,
        isLoggedIn: true,
      },
    }));
    setActiveNav('Dashboard');
    setFocusedRecord(null);
    return { ok: true, user: target };
  }, [state.accounts]);

  const login = useCallback((roleOrEmail = 'Administrator') => {
    const byEmail = state.accounts.find((a) => a.email.toLowerCase() === String(roleOrEmail).toLowerCase());
    if (byEmail) {
      return authenticate({ accountId: byEmail.id });
    }
    const byRole = state.accounts.find((a) => a.role === roleOrEmail && a.status === 'Active');
    if (byRole) {
      return authenticate({ accountId: byRole.id });
    }
    return authenticate({ accountId: 'ACC-ADMIN' });
  }, [state.accounts, authenticate]);

  const logout = useCallback(() => {
    setState((prev) => ({
      ...prev,
      currentUser: { ...prev.currentUser, isLoggedIn: false },
    }));
    setActiveNav('Dashboard');
    setFocusedRecord(null);
  }, []);

  const resetAccountPassword = useCallback((email, newPassword) => {
    const target = state.accounts.find((a) => a.email.toLowerCase() === String(email || '').trim().toLowerCase());
    if (!target) {
      return { ok: false, error: 'Email address is not registered.' };
    }
    if (!newPassword || newPassword.length < 8) {
      return { ok: false, error: 'Password must be at least 8 characters.' };
    }
    const nextHash = hashPassword(newPassword);
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => (a.id === target.id ? { ...a, passwordHash: nextHash } : a)),
    }));
    showToast(`Password updated for ${target.name}.`);
    return { ok: true };
  }, [state.accounts, showToast]);

  const toggleAccountStatus = useCallback((linkedId, nextStatus) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.linkedId === linkedId ? { ...a, status: nextStatus } : a
      ),
      doctors: prev.doctors.map((d) =>
        d.id === linkedId ? { ...d, loginStatus: nextStatus } : d
      ),
      staff: prev.staff.map((s) =>
        s.id === linkedId ? { ...s, loginStatus: nextStatus } : s
      ),
    }));
    showToast(`Login account marked ${nextStatus}.`);
  }, [showToast]);

  // Doctor availability & slot conflict evaluator
  const getDoctorScheduleInfo = useCallback((doctorName, dateLabel) => {
    const doc = state.doctors.find((d) => d.name === doctorName);
    if (!doc) {
      return {
        doctor: null,
        isOnLeave: false,
        isUnavailable: true,
        isWorkingDay: false,
        bookedSlots: [],
        availableSlots: [],
        slotDetails: [],
      };
    }

    const isOnLeave = doc.status === 'On Leave' || doc.leaveStatus === 'On Leave';
    const isUnavailable = doc.status === 'Unavailable' || doc.status === 'In Surgery';
    let isWorkingDay = true;
    if (dateLabel) {
      const parsed = new Date(dateLabel);
      if (!Number.isNaN(parsed.getTime())) {
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const weekday = dayNames[parsed.getDay()];
        const workingDays = parseWorkingDayRange(doc.days);
        isWorkingDay = workingDays.has(weekday);
      }
    }

    const matchingApts = state.appointments.filter(
      (a) => a.doctor === doctorName && a.status !== 'Cancelled' && (!dateLabel || a.date === dateLabel)
    );
    const bookedMap = new Map();
    matchingApts.forEach((a) => {
      bookedMap.set(a.time, a);
    });

    const slotDetails = appointmentTimeSlots.map((slot) => {
      const existing = bookedMap.get(slot);
      const status = isOnLeave
        ? 'On Leave'
        : isUnavailable || !isWorkingDay
          ? 'Unavailable'
          : existing
            ? 'Booked'
            : 'Available';
      return {
        time: slot,
        status,
        appointment: existing || null,
      };
    });

    const bookedSlots = slotDetails.filter((s) => s.status === 'Booked').map((s) => s.time);
    const availableSlots = slotDetails.filter((s) => s.status === 'Available').map((s) => s.time);

    return {
      doctor: doc,
      isOnLeave,
      isUnavailable,
      isWorkingDay,
      bookedSlots,
      availableSlots,
      slotDetails,
    };
  }, [state.doctors, state.appointments]);

  // --- Patients CRUD ---
  const addPatient = useCallback((data) => {
    if (!permissions.canManagePatients) {
      showToast('Permission denied.', 'error');
      return null;
    }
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
  }, [permissions.canManagePatients, state.patients, appendActivity, showToast]);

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
    if (!permissions.canDeletePatients) {
      showToast('Permission denied.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      patients: prev.patients.filter((p) => p.id !== id),
    }));
    showToast('Patient record deleted.', 'info');
  }, [permissions.canDeletePatients, showToast]);

  // --- Patient Clinical Records ---
  const addMedicalHistory = useCallback((entry) => {
    if (!permissions.canEditMedicalNotes) {
      showToast('Only authorized doctors/admins can add medical notes.', 'error');
      return;
    }
    const id = nextSequentialId(state.medicalHistory, 'id', 'MH-', 101, 3);
    setState((prev) => ({
      ...prev,
      medicalHistory: [{ ...entry, id }, ...prev.medicalHistory],
    }));
    showToast('Consultation note added.');
  }, [permissions.canEditMedicalNotes, state.medicalHistory, showToast]);

  const addPrescription = useCallback((entry) => {
    if (!permissions.canPrescribe) {
      showToast('Only authorized doctors/admins can prescribe medicines.', 'error');
      return;
    }
    const id = nextSequentialId(state.prescriptions, 'id', 'RX-', 101, 3);
    setState((prev) => ({
      ...prev,
      prescriptions: [{ ...entry, id }, ...prev.prescriptions],
    }));
    showToast('Prescription added to patient record.');
  }, [permissions.canPrescribe, state.prescriptions, showToast]);

  const addVitalRecord = useCallback((entry) => {
    const id = nextSequentialId(state.vitals, 'id', 'VIT-', 101, 3);
    setState((prev) => ({
      ...prev,
      vitals: [{ ...entry, id }, ...prev.vitals],
    }));
    showToast('Vitals recorded.');
  }, [state.vitals, showToast]);

  const addPatientDocument = useCallback((entry) => {
    const id = nextSequentialId(state.patientDocuments, 'id', 'DOCU-', 101, 3);
    setState((prev) => ({
      ...prev,
      patientDocuments: [{ ...entry, id }, ...prev.patientDocuments],
    }));
    showToast(`Document "${entry.name}" attached.`);
  }, [state.patientDocuments, showToast]);

  // --- Doctors CRUD (Admin only for mutations) ---
  const addDoctor = useCallback((data) => {
    if (!permissions.canManageDoctors) {
      showToast('Only Administrators can add doctors.', 'error');
      return;
    }
    const id = data.id?.trim() || nextSequentialId(state.doctors, 'id', 'DOC-', 1, 3);
    const nextDoc = {
      ...data,
      id,
      initials: getInitials(data.name),
      patients: data.patients || '0',
      department: data.department || data.specialty,
      workingHours: data.workingHours || '09:00 AM - 05:00 PM',
      leaveStatus: data.status === 'On Leave' ? 'On Leave' : 'Active',
      loginStatus: data.loginStatus || 'Active',
    };
    const nextAccount = {
      id: `ACC-${id}`,
      name: nextDoc.name,
      email: nextDoc.email || `${id.toLowerCase()}@medixhospital.in`,
      role: 'Doctor',
      department: nextDoc.department,
      designation: nextDoc.specialty,
      linkedType: 'doctor',
      linkedId: id,
      status: nextDoc.loginStatus,
      passwordHash: data.initialPassword ? hashPassword(data.initialPassword) : DEFAULT_PASS_HASH,
    };
    setState((prev) => ({
      ...prev,
      doctors: [nextDoc, ...prev.doctors],
      accounts: [nextAccount, ...prev.accounts],
    }));
    appendActivity({
      title: 'Doctor Added',
      description: `${nextDoc.name} (${nextDoc.department}) added with login account`,
      page: 'Doctors',
      severity: 'info',
    });
    showToast(`${nextDoc.name} added.`);
  }, [permissions.canManageDoctors, state.doctors, appendActivity, showToast]);

  const updateDoctor = useCallback((id, updates) => {
    if (!permissions.canManageDoctors) {
      showToast('Only Administrators can update doctor availability or profiles.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      doctors: prev.doctors.map((d) =>
        d.id === id
          ? {
              ...d,
              ...updates,
              initials: getInitials(updates.name || d.name),
              leaveStatus:
                updates.leaveStatus ||
                (updates.status === 'On Leave' ? 'On Leave' : updates.status ? 'Active' : d.leaveStatus),
            }
          : d
      ),
      accounts: prev.accounts.map((a) =>
        a.linkedId === id
          ? {
              ...a,
              name: updates.name || a.name,
              email: updates.email || a.email,
              department: updates.department || a.department,
              status: updates.loginStatus || a.status,
            }
          : a
      ),
    }));
    showToast('Doctor availability & profile updated.');
  }, [permissions.canManageDoctors, showToast]);

  const deleteDoctor = useCallback((id) => {
    if (!permissions.canManageDoctors) {
      showToast('Permission denied.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      doctors: prev.doctors.filter((d) => d.id !== id),
      accounts: prev.accounts.filter((a) => a.linkedId !== id),
    }));
    showToast('Doctor removed.', 'info');
  }, [permissions.canManageDoctors, showToast]);

  // --- Staff Management CRUD (Non-doctor employees only) ---
  const addStaff = useCallback((data) => {
    if (!permissions.canManageStaff) {
      showToast('Permission denied.', 'error');
      return;
    }
    const id = data.id?.trim() || nextSequentialId(state.staff, 'id', 'STF-', 1, 3);
    const derivedRole = resolveStaffRole(data.designation, data.department);
    const nextStaff = {
      ...data,
      id,
      initials: getInitials(data.name),
      roleKey: derivedRole,
      loginStatus: data.loginStatus || 'Active',
    };
    const nextAccount = {
      id: `ACC-${id}`,
      name: nextStaff.name,
      email: nextStaff.email,
      role: derivedRole,
      department: nextStaff.department,
      designation: nextStaff.designation,
      assignedWard: nextStaff.assignedWard || '',
      linkedType: 'staff',
      linkedId: id,
      status: nextStaff.loginStatus,
      passwordHash: data.initialPassword ? hashPassword(data.initialPassword) : DEFAULT_PASS_HASH,
    };
    setState((prev) => ({
      ...prev,
      staff: [nextStaff, ...prev.staff],
      accounts: [nextAccount, ...prev.accounts],
    }));
    appendActivity({
      title: 'Staff Member Added',
      description: `${nextStaff.name} (${nextStaff.designation} · ${nextStaff.department})`,
      page: 'Staff',
      severity: 'info',
    });
    showToast(`${nextStaff.name} added to Staff directory.`);
  }, [permissions.canManageStaff, state.staff, appendActivity, showToast]);

  const updateStaff = useCallback((id, updates) => {
    if (!permissions.canManageStaff) {
      showToast('Permission denied.', 'error');
      return;
    }
    const nextRole = updates.designation || updates.department
      ? resolveStaffRole(updates.designation, updates.department)
      : undefined;
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) =>
        s.id === id
          ? {
              ...s,
              ...updates,
              initials: getInitials(updates.name || s.name),
              roleKey: nextRole || s.roleKey,
            }
          : s
      ),
      accounts: prev.accounts.map((a) =>
        a.linkedId === id
          ? {
              ...a,
              name: updates.name || a.name,
              email: updates.email || a.email,
              department: updates.department || a.department,
              designation: updates.designation || a.designation,
              assignedWard: updates.assignedWard ?? a.assignedWard,
              role: nextRole || a.role,
              status: updates.loginStatus || a.status,
            }
          : a
      ),
    }));
    showToast('Staff record updated.');
  }, [permissions.canManageStaff, showToast]);

  const deleteStaff = useCallback((id) => {
    if (!permissions.canDeleteStaff) {
      showToast('Permission denied.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
      accounts: prev.accounts.filter((a) => a.linkedId !== id),
    }));
    showToast('Staff member removed.', 'info');
  }, [permissions.canDeleteStaff, showToast]);

  // --- Appointments CRUD ---
  const bookAppointment = useCallback((data) => {
    const info = getDoctorScheduleInfo(data.doctor, data.date);
    if (info.isOnLeave) {
      const error = `${data.doctor} is currently On Leave. Choose another doctor.`;
      showToast(error, 'error');
      return { ok: false, error };
    }
    if (info.isUnavailable) {
      const error = `${data.doctor} is unavailable on ${data.date}.`;
      showToast(error, 'error');
      return { ok: false, error };
    }
    if (!info.isWorkingDay) {
      const error = `${data.doctor} does not work on ${data.date} (${info.doctor?.days}).`;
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
      const error = `${data.doctor} is already booked at ${data.time} on ${data.date}.`;
      showToast(error, 'error');
      return { ok: false, error };
    }

    const id = data.id?.trim() || nextSequentialId(state.appointments, 'id', 'APT-', 201, 3);
    const department = data.department || info.doctor?.department || 'General Medicine';
    const nextApt = { ...data, id, department };

    setState((prev) => {
      // Update patient's assigned doctor when requested
      const updatedPatients = data.assignDoctorToPatient
        ? prev.patients.map((p) => (p.name === data.patient ? { ...p, doctor: data.doctor } : p))
        : prev.patients;
      return {
        ...prev,
        appointments: [nextApt, ...prev.appointments],
        patients: updatedPatients,
      };
    });

    appendActivity({
      title: 'Appointment Booked',
      description: `${data.patient} with ${data.doctor} (${department}) on ${data.date} at ${data.time}`,
      page: 'Appointments',
      severity: 'info',
    });
    showToast('Appointment booked successfully.');
    return { ok: true, appointment: nextApt };
  }, [getDoctorScheduleInfo, state.appointments, appendActivity, showToast]);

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
    const id = data.id?.trim() || nextSequentialId(state.admissions, 'id', 'ADM-', 101, 3);
    const wardBucket = categoryToWardBucket(data.admissionCategory || data.ward);
    const nextAdm = {
      ...data,
      id,
      ward: wardBucket,
      admissionCategory: data.admissionCategory || 'General Ward',
      days: data.days || '1',
    };
    setState((prev) => ({
      ...prev,
      admissions: [nextAdm, ...prev.admissions],
    }));
    appendActivity({
      title: 'New Patient Admission',
      description: `${data.patient} admitted to ${nextAdm.admissionCategory} (${data.bed})`,
      page: 'Admissions',
      severity: data.status === 'Critical' ? 'danger' : 'info',
    });
    showToast(`${data.patient} admitted to ${nextAdm.admissionCategory}.`);
  }, [state.admissions, appendActivity, showToast]);

  const updateAdmission = useCallback((id, updates) => {
    setState((prev) => ({
      ...prev,
      admissions: prev.admissions.map((a) => {
        if (a.id !== id) return a;
        const nextCat = updates.admissionCategory || a.admissionCategory;
        return {
          ...a,
          ...updates,
          ward: updates.admissionCategory ? categoryToWardBucket(nextCat) : a.ward,
        };
      }),
    }));
    showToast(updates.status === 'Discharged' ? 'Patient discharged.' : 'Admission updated.');
  }, [showToast]);

  // --- Billing / Invoices CRUD ---
  const createInvoice = useCallback((data) => {
    if (!permissions.canCreateInvoices) {
      showToast('Permission denied.', 'error');
      return;
    }
    const invoice = data.invoice?.trim() || nextSequentialId(state.invoices, 'invoice', 'INV-', 1041, 4);
    const nextInv = { ...data, invoice };
    setState((prev) => ({
      ...prev,
      invoices: [nextInv, ...prev.invoices],
    }));
    appendActivity({
      title: 'New Invoice Created',
      description: `Invoice for ${data.patient} — ${formatINR(data.total)} (${data.status})`,
      page: 'Billing',
      severity: data.status === 'Pending' ? 'warning' : 'info',
    });
    showToast('Invoice saved.');
  }, [permissions.canCreateInvoices, state.invoices, appendActivity, showToast]);

  const updateInvoice = useCallback((invoiceId, updates) => {
    if (!permissions.canEditInvoices) {
      showToast('Permission denied.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) =>
        inv.invoice === invoiceId ? { ...inv, ...updates } : inv
      ),
    }));
    showToast(`Invoice ${invoiceId} updated.`);
  }, [permissions.canEditInvoices, showToast]);

  // --- Pharmacy CRUD ---
  const addDrug = useCallback((data) => {
    if (!permissions.canManagePharmacy) {
      showToast('Permission denied.', 'error');
      return;
    }
    const id = data.id?.trim() || nextSequentialId(state.pharmacy, 'id', 'MED-', 1, 2);
    const nextDrug = { ...data, id };
    setState((prev) => ({
      ...prev,
      pharmacy: [nextDrug, ...prev.pharmacy],
    }));
    appendActivity({
      title: 'Pharmacy Inventory Updated',
      description: `${data.name} added (${data.stock} units at ${formatINR(data.price, { forceDecimals: true })})`,
      page: 'Pharmacy',
      severity: Number(data.stock) <= Number(data.reorder) ? 'warning' : 'info',
    });
    showToast(`${data.name} added to inventory.`);
  }, [permissions.canManagePharmacy, state.pharmacy, appendActivity, showToast]);

  const updateDrug = useCallback((id, updates) => {
    setState((prev) => ({
      ...prev,
      pharmacy: prev.pharmacy.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    }));
    showToast('Drug record updated.');
  }, [showToast]);

  const deleteDrug = useCallback((id) => {
    if (!permissions.canDeletePharmacy) {
      showToast('Permission denied.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      pharmacy: prev.pharmacy.filter((d) => d.id !== id),
    }));
    showToast('Drug deleted from inventory.', 'info');
  }, [permissions.canDeletePharmacy, showToast]);

  // --- Laboratory CRUD ---
  const addLabRequest = useCallback((data) => {
    const id = data.id?.trim() || nextSequentialId(state.labRequests, 'id', 'LAB-', 501, 3);
    const nextLab = {
      ...data,
      id,
      result: data.result || '-',
      reportFile: data.reportFile || '',
    };
    setState((prev) => ({
      ...prev,
      labRequests: [nextLab, ...prev.labRequests],
    }));
    appendActivity({
      title: 'New Laboratory Request',
      description: `${data.test} requested for ${data.patient}`,
      page: 'Laboratory',
      severity: data.status === 'Pending' ? 'warning' : 'info',
    });
    showToast(`Lab request for ${data.patient} created.`);
  }, [state.labRequests, appendActivity, showToast]);

  const updateLabRequest = useCallback((id, updates) => {
    setState((prev) => ({
      ...prev,
      labRequests: prev.labRequests.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    }));
    if (updates.status === 'Completed') {
      appendActivity({
        title: 'Lab Report Completed',
        description: `Report for ${id} is ready and linked to patient profile`,
        page: 'Laboratory',
        severity: 'info',
      });
    }
    showToast(`Lab request ${id} updated.`);
  }, [appendActivity, showToast]);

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

  // --- Scoped data views respecting RBAC ---
  const visibleAdmissions = useMemo(() => {
    if (role === 'Doctor') {
      return state.admissions.filter((a) => a.doctor === currentUser.name);
    }
    if (role === 'Nursing') {
      const wardTarget = (currentUser.assignedWard || 'General Ward').toLowerCase();
      return state.admissions.filter((a) => {
        const cat = String(a.admissionCategory || a.ward || '').toLowerCase();
        if (wardTarget.includes('general')) {
          return cat.includes('general') || cat.includes('women') || cat.includes('men');
        }
        return cat.includes(wardTarget) || String(a.ward || '').toLowerCase().includes(wardTarget);
      });
    }
    if (!permissions.pages.includes('Admissions') && role !== 'Administrator') {
      return [];
    }
    return state.admissions;
  }, [role, currentUser.name, currentUser.assignedWard, permissions.pages, state.admissions]);

  const visibleAppointments = useMemo(() => {
    if (role === 'Doctor') {
      return state.appointments.filter((a) => a.doctor === currentUser.name);
    }
    if (!permissions.pages.includes('Appointments')) {
      return [];
    }
    return state.appointments;
  }, [role, currentUser.name, permissions.pages, state.appointments]);

  const visiblePatients = useMemo(() => {
    if (role === 'Doctor') {
      const assignedNames = new Set([
        ...state.appointments.filter((a) => a.doctor === currentUser.name).map((a) => a.patient),
        ...state.admissions.filter((a) => a.doctor === currentUser.name).map((a) => a.patient),
      ]);
      return state.patients.filter((p) => p.doctor === currentUser.name || assignedNames.has(p.name));
    }
    if (role === 'Nursing') {
      const wardPatients = new Set(visibleAdmissions.map((a) => a.patient));
      return state.patients.filter((p) => wardPatients.has(p.name));
    }
    if (role === 'Laboratory') {
      const labPatients = new Set(state.labRequests.map((l) => l.patient));
      return state.patients.filter((p) => labPatients.has(p.name));
    }
    if (role === 'Billing') {
      return state.patients.map((p) => ({
        id: p.id,
        initials: p.initials,
        name: p.name,
        email: p.email,
        phone: p.phone,
        status: p.status,
      }));
    }
    if (!permissions.pages.includes('Patients')) {
      return [];
    }
    return state.patients;
  }, [
    role,
    currentUser.name,
    permissions.pages,
    state.patients,
    state.appointments,
    state.admissions,
    state.labRequests,
    visibleAdmissions,
  ]);

  const visibleLabRequests = useMemo(() => {
    if (role === 'Doctor') {
      const myPatientNames = new Set(visiblePatients.map((p) => p.name));
      return state.labRequests.filter(
        (l) => l.orderedBy === currentUser.name || myPatientNames.has(l.patient)
      );
    }
    if (!permissions.pages.includes('Laboratory')) {
      return [];
    }
    return state.labRequests;
  }, [role, currentUser.name, permissions.pages, state.labRequests, visiblePatients]);

  const visibleInvoices = useMemo(() => {
    if (!permissions.canAccessBilling) return [];
    return state.invoices;
  }, [permissions.canAccessBilling, state.invoices]);

  const visibleStaff = useMemo(() => {
    if (!permissions.canManageStaff) return [];
    return state.staff;
  }, [permissions.canManageStaff, state.staff]);

  // Live Ward Occupancy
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

  // Live Dashboard Stats
  const dashboardStats = useMemo(() => {
    const basePatientsTotal = parseAmount(initialDashboardStats[0].value);
    const baseDoctorsActive = parseAmount(initialDashboardStats[1].value);
    const baseAppointmentsToday = parseAmount(initialDashboardStats[2].value);
    const baseRevenue = parseAmount(initialDashboardStats[3].value);

    const initialTotalBilled = initialBillingRows.reduce((s, r) => s + parseAmount(r.total), 0);
    const liveTotalBilled = state.invoices.reduce((s, r) => s + parseAmount(r.total), 0);

    const initialOnLeave = initialDoctors.filter((d) => d.status === 'On Leave').length;
    const liveOnLeave = state.doctors.filter((d) => d.status === 'On Leave' || d.leaveStatus === 'On Leave').length;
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

  const recentPatients = useMemo(() => {
    return visiblePatients.slice(0, 4).map((p) => ({
      id: p.id,
      initials: p.initials || getInitials(p.name),
      name: p.name,
      condition: p.condition || 'Consultation',
      doctor: p.doctor || '—',
      date: p.admitted || '—',
      status: p.status,
    }));
  }, [visiblePatients]);

  const liveAlerts = useMemo(() => {
    const items = [];
    const allowed = new Set(permissions.pages);

    if (allowed.has('Pharmacy')) {
      state.pharmacy
        .filter((d) => Number(d.stock) <= Number(d.reorder))
        .forEach((d) => {
          items.push({
            type: 'warning',
            text: `${d.name} — low stock (${d.stock} units)`,
            targetPage: 'Pharmacy',
          });
        });
    }

    if (allowed.has('Admissions')) {
      const criticalPatients = visibleAdmissions.filter((a) => a.status === 'Critical');
      if (criticalPatients.length > 0) {
        items.push({
          type: 'danger',
          text: `${criticalPatients[0].patient} — critical vitals`,
          targetPage: 'Admissions',
        });
      }
    }

    if (allowed.has('Laboratory')) {
      const pendingLabs = visibleLabRequests.filter((l) => l.status !== 'Completed');
      if (pendingLabs.length > 0) {
        items.push({
          type: 'info',
          text: `${pendingLabs.length} lab reports in workflow`,
          targetPage: 'Laboratory',
        });
      }
    }

    if (items.length === 0 && role === 'Administrator') {
      return initialAlerts.map((a) => ({ ...a, targetPage: 'Dashboard' }));
    }
    return items.slice(0, 4);
  }, [permissions.pages, role, state.pharmacy, visibleAdmissions, visibleLabRequests]);

  const notifications = useMemo(() => {
    const list = [];
    const prefs = state.settings.preferences;
    const allowed = new Set(permissions.pages);

    state.activityLog
      .filter((act) => !act.page || allowed.has(act.page))
      .forEach((act) => {
        list.push({
          id: act.id,
          title: act.title,
          description: act.description,
          time: act.timestamp,
          page: act.page,
          severity: act.severity || 'info',
        });
      });

    if (prefs.notifyLowStock && allowed.has('Pharmacy')) {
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
    }

    if (prefs.notifyPendingPayments && permissions.canAccessBilling) {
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

    if (prefs.notifyPendingLabs && allowed.has('Laboratory')) {
      visibleLabRequests
        .filter((lab) => lab.status === 'Pending' || lab.status === 'Sample Collected')
        .forEach((lab) => {
          list.push({
            id: `notif-lab-${lab.id}`,
            title: `Lab Test ${lab.status}`,
            description: `${lab.test} for ${lab.patient} (${lab.id})`,
            time: lab.date,
            page: 'Laboratory',
            severity: 'info',
          });
        });
    }

    if (prefs.notifyAppointments && allowed.has('Appointments')) {
      visibleAppointments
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

    return list.map((item) => ({
      ...item,
      read: state.readNotificationIds.includes(item.id),
    }));
  }, [
    state.activityLog,
    state.pharmacy,
    state.invoices,
    state.settings.preferences,
    state.readNotificationIds,
    permissions.pages,
    permissions.canAccessBilling,
    visibleLabRequests,
    visibleAppointments,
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

  // Public account list without password hashes for Login Quick-Switch
  const availableLoginAccounts = useMemo(
    () =>
      state.accounts
        .filter((a) => a.status === 'Active')
        .map(({ passwordHash, ...safe }) => safe),
    [state.accounts]
  );

  const value = useMemo(
    () => ({
      ...state,
      // Keep direct & scoped collections clearly available
      visiblePatients,
      visibleAppointments,
      visibleAdmissions,
      visibleLabRequests,
      visibleInvoices,
      visibleStaff,
      availableLoginAccounts,
      currentUser,
      role,
      permissions,
      activeNav,
      setActiveNav,
      navigateTo,
      focusedRecord,
      setFocusedRecord,
      toast,
      showToast,
      authenticate,
      login,
      logout,
      resetAccountPassword,
      toggleAccountStatus,
      getDoctorScheduleInfo,
      addPatient,
      updatePatient,
      deletePatient,
      addMedicalHistory,
      addPrescription,
      addVitalRecord,
      addPatientDocument,
      addDoctor,
      updateDoctor,
      deleteDoctor,
      addStaff,
      updateStaff,
      deleteStaff,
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
      visiblePatients,
      visibleAppointments,
      visibleAdmissions,
      visibleLabRequests,
      visibleInvoices,
      visibleStaff,
      availableLoginAccounts,
      currentUser,
      role,
      permissions,
      activeNav,
      navigateTo,
      focusedRecord,
      toast,
      showToast,
      authenticate,
      login,
      logout,
      resetAccountPassword,
      toggleAccountStatus,
      getDoctorScheduleInfo,
      addPatient,
      updatePatient,
      deletePatient,
      addMedicalHistory,
      addPrescription,
      addVitalRecord,
      addPatientDocument,
      addDoctor,
      updateDoctor,
      deleteDoctor,
      addStaff,
      updateStaff,
      deleteStaff,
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
