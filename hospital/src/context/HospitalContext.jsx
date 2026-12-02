import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  hospitalDepartments,
  appointmentTimeSlots,
} from '../data/mockData';
import { hmsApi } from '../services/hmsApi';
import { getAuthToken, setAuthToken } from '../services/apiClient';
import { formatINR } from '../utils/currency';
import { getInitials, toInputDate } from '../utils/formatters';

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
  Manager: {
    pages: ['Dashboard', 'Patients', 'Doctors', 'Appointments', 'Admissions', 'Billing', 'Pharmacy', 'Laboratory', 'Staff', 'Reports', 'Settings'],
    canViewMedicalNotes: true,
    canEditMedicalNotes: false,
    canPrescribe: false,
    canRequestLab: true,
    canUpdateLabStatus: true,
    canManageDoctors: true,
    canScheduleAppointments: true,
    canManagePatients: true,
    canDeletePatients: false,
    canManageAdmissions: true,
    canAccessBilling: true,
    canCreateInvoices: true,
    canEditInvoices: true,
    canManagePharmacy: true,
    canDeletePharmacy: false,
    canManageStaff: true,
    canDeleteStaff: false,
    canExportReports: true,
    canEditHospitalSettings: true,
    canEditSecurity: false,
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
  if (d.includes('manager') && dept.includes('administration')) return 'Manager';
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
    name: '',
    email: '',
    phone: '+91 98450 22190',
    department: '',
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

const DEFAULT_USER = {
  userId: '',
  id: '',
  name: '',
  email: '',
  role: 'Administrator',
  department: '',
  designation: '',
  assignedWard: '',
  linkedId: '',
  isLoggedIn: false,
};

function parseWorkingDayRange(daysRange) {
  const dayOrder = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const cleaned = String(daysRange || '').trim();
  if (!cleaned) return new Set(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const parts = cleaned.split('-').map((p) => p.trim());
  if (parts.length === 2) {
    const startIdx = dayOrder.findIndex((d) => d.toLowerCase() === parts[0].toLowerCase());
    const endIdx = dayOrder.findIndex((d) => d.toLowerCase() === parts[1].toLowerCase());
    if (startIdx >= 0 && endIdx >= 0) {
      const set = new Set();
      for (let i = 0; i < 7; i += 1) {
        const idx = (startIdx + i) % 7;
        set.add(dayOrder[idx]);
        if (idx === endIdx) break;
      }
      return set;
    }
  }
  return new Set(dayOrder);
}

const WARD_CAPACITIES = [
  { label: 'General', total: 40, color: '#18b7ff' },
  { label: 'ICU', total: 12, color: '#18b7ff' },
  { label: 'Pediatrics', total: 15, color: '#18b7ff' },
  { label: 'Surgery', total: 10, color: '#18b7ff' },
];

const HospitalContext = createContext(null);

export function HospitalProvider({ children }) {
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [staff, setStaff] = useState([]);
  const [departments, setDepartments] = useState(hospitalDepartments);
  const [appointments, setAppointments] = useState([]);
  const [admissions, setAdmissions] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [pharmacy, setPharmacy] = useState([]);
  const [labRequests, setLabRequests] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [notificationsList, setNotificationsList] = useState([]);
  const [loginAccounts, setLoginAccounts] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [currentUser, setCurrentUser] = useState(DEFAULT_USER);
  const [serverPermissions, setServerPermissions] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [toast, setToast] = useState(null);
  const [focusedRecord, setFocusedRecord] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const role = currentUser.role || 'Administrator';
  const permissions = useMemo(
    () => serverPermissions || ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.Receptionist,
    [serverPermissions, role]
  );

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

  const loadLoginMetadata = useCallback(async () => {
    const [brandRes, dirRes] = await Promise.all([
      hmsApi.getPublicBranding(),
      hmsApi.getLoginDirectory(),
    ]);
    if (brandRes.ok && brandRes.data) {
      setSettings((prev) => ({
        ...prev,
        hospital: {
          ...prev.hospital,
          name: brandRes.data.name || prev.hospital.name,
          address: brandRes.data.address || prev.hospital.address,
          phone: brandRes.data.phone || prev.hospital.phone,
          email: brandRes.data.email || prev.hospital.email,
          logoText: brandRes.data.logoText || prev.hospital.logoText,
        },
      }));
    }
    if (dirRes.ok && Array.isArray(dirRes.data)) {
      setLoginAccounts(dirRes.data);
    }
  }, []);

  const refreshAllData = useCallback(async (userObj, permsObj) => {
    const activeRole = userObj?.role || 'Administrator';
    const p = permsObj || ROLE_PERMISSIONS[activeRole] || ROLE_PERMISSIONS.Receptionist;
    const pageSet = new Set(p.pages || []);

    setIsLoading(true);
    setApiError('');

    try {
      const tasks = [];
      const assign = (promise, setter) => {
        tasks.push(
          promise.then((res) => {
            if (res.ok && res.data !== null) setter(res.data);
          })
        );
      };

      assign(hmsApi.getDepartments(), (list) => {
        if (Array.isArray(list) && list.length > 0) {
          setDepartments(list.map((d) => d.name));
        }
      });
      assign(hmsApi.getSettings(), (srvSettings) => {
        setSettings((prev) => ({
          ...prev,
          hospital: srvSettings.hospital || prev.hospital,
          preferences: srvSettings.preferences || prev.preferences,
          security: srvSettings.security || prev.security,
          profile: {
            ...prev.profile,
            name: userObj?.name || prev.profile.name,
            email: userObj?.email || prev.profile.email,
            department: userObj?.department || prev.profile.department,
          },
        }));
      });
      assign(hmsApi.getNotifications(), (list) => setNotificationsList(Array.isArray(list) ? list : []));

      if (pageSet.has('Patients') || activeRole === 'Billing' || activeRole === 'Laboratory') {
        assign(hmsApi.getPatients(), (list) => setPatients(Array.isArray(list) ? list : []));
      } else {
        setPatients([]);
      }

      if (['Administrator', 'Manager', 'Doctor', 'Receptionist', 'HR', 'Nursing'].includes(activeRole)) {
        assign(hmsApi.getDoctors(), (list) => setDoctors(Array.isArray(list) ? list : []));
      } else {
        setDoctors([]);
      }

      if (pageSet.has('Appointments')) {
        assign(hmsApi.getAppointments(), (list) => setAppointments(Array.isArray(list) ? list : []));
      } else {
        setAppointments([]);
      }

      if (pageSet.has('Admissions') || activeRole === 'Doctor') {
        assign(hmsApi.getAdmissions(), (list) => setAdmissions(Array.isArray(list) ? list : []));
      } else {
        setAdmissions([]);
      }

      if (p.canAccessBilling) {
        assign(hmsApi.getInvoices(), (list) => setInvoices(Array.isArray(list) ? list : []));
        assign(hmsApi.getPayments(), (list) => setPayments(Array.isArray(list) ? list : []));
      } else {
        setInvoices([]);
        setPayments([]);
      }

      if (pageSet.has('Pharmacy') || p.canPrescribe) {
        assign(hmsApi.getMedicines(), (list) => setPharmacy(Array.isArray(list) ? list : []));
      } else {
        setPharmacy([]);
      }

      if (pageSet.has('Laboratory')) {
        assign(hmsApi.getLabRequests(), (list) => setLabRequests(Array.isArray(list) ? list : []));
      } else {
        setLabRequests([]);
      }

      if (p.canManageStaff) {
        assign(hmsApi.getStaff(), (list) => setStaff(Array.isArray(list) ? list : []));
      } else {
        setStaff([]);
      }

      if (p.canViewMedicalNotes) {
        assign(hmsApi.getPrescriptions(), (list) => setPrescriptions(Array.isArray(list) ? list : []));
      } else {
        setPrescriptions([]);
      }

      await Promise.all(tasks);
    } catch {
      setApiError('Some modules could not be synchronized with the backend.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Boot session from stored JWT token and public API directory
  useEffect(() => {
    let active = true;
    const tokenAtBoot = getAuthToken();
    const init = async () => {
      await loadLoginMetadata();
      if (!tokenAtBoot || !active) return;
      const meRes = await hmsApi.getMe();
      if (!active) return;
      if (meRes.ok && meRes.data?.user) {
        const loggedUser = { ...meRes.data.user, isLoggedIn: true };
        setCurrentUser(loggedUser);
        setServerPermissions(meRes.data.permissions || ROLE_PERMISSIONS[loggedUser.role] || null);
        await refreshAllData(loggedUser, meRes.data.permissions);
      } else {
        setAuthToken('');
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [loadLoginMetadata, refreshAllData]);

  // Authentication Handlers
  const authenticate = useCallback(async ({ email, password }) => {
    const res = await hmsApi.login({ email, password });
    if (!res.ok || !res.data?.token) {
      return { ok: false, error: res.error || 'Authentication failed.' };
    }

    setAuthToken(res.data.token);
    const loggedUser = { ...res.data.user, isLoggedIn: true };
    setCurrentUser(loggedUser);
    setServerPermissions(res.data.permissions || ROLE_PERMISSIONS[loggedUser.role] || null);
    setActiveNav('Dashboard');
    setFocusedRecord(null);
    await refreshAllData(loggedUser, res.data.permissions);
    return { ok: true, user: loggedUser };
  }, [refreshAllData]);

  const logout = useCallback(() => {
    setAuthToken('');
    setCurrentUser(DEFAULT_USER);
    setServerPermissions(null);
    setPatients([]);
    setDoctors([]);
    setStaff([]);
    setAppointments([]);
    setAdmissions([]);
    setInvoices([]);
    setPayments([]);
    setPharmacy([]);
    setLabRequests([]);
    setPrescriptions([]);
    setNotificationsList([]);
    setActiveNav('Dashboard');
    setFocusedRecord(null);
    loadLoginMetadata();
  }, [loadLoginMetadata]);

  const resetAccountPassword = useCallback(async (email, newPassword, currentPassword = '') => {
    const res = await hmsApi.resetPassword({
      email,
      newPassword,
      ...(currentPassword ? { currentPassword } : {}),
    });
    if (!res.ok) {
      showToast(res.error || 'Password update failed.', 'error');
      return { ok: false, error: res.error };
    }
    showToast(res.data?.message || 'Password updated.');
    return { ok: true };
  }, [showToast]);

  const toggleAccountStatus = useCallback(async (linkedId, nextStatus) => {
    const res = await hmsApi.updateAccountStatus(linkedId, nextStatus);
    if (!res.ok) {
      showToast(res.error || 'Failed to update account status.', 'error');
      return { ok: false, error: res.error };
    }
    setDoctors((prev) => prev.map((d) => (d.id === linkedId ? { ...d, loginStatus: nextStatus } : d)));
    setStaff((prev) => prev.map((s) => (s.id === linkedId ? { ...s, loginStatus: nextStatus } : s)));
    await loadLoginMetadata();
    showToast(`Login account marked ${nextStatus}.`);
    return { ok: true };
  }, [loadLoginMetadata, showToast]);

  // Synchronous schedule evaluator backed by real MongoDB doctors & appointments
  const getDoctorScheduleInfo = useCallback((doctorName, dateLabel) => {
    const doc = doctors.find((d) => d.name === doctorName);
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
    const targetIso = toInputDate(dateLabel);

    let isWorkingDay = true;
    if (dateLabel) {
      const parsed = new Date(targetIso ? `${targetIso}T00:00:00` : dateLabel);
      if (!Number.isNaN(parsed.getTime())) {
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const weekday = dayNames[parsed.getDay()];
        const workingDays = parseWorkingDayRange(doc.days);
        isWorkingDay = workingDays.has(weekday);
      }
    }

    const matchingApts = appointments.filter((a) => {
      if (a.doctor !== doctorName || a.status === 'Cancelled') return false;
      if (!dateLabel) return true;
      return a.date === dateLabel || (targetIso && (a.isoDate === targetIso || toInputDate(a.date) === targetIso));
    });

    const bookedMap = new Map();
    matchingApts.forEach((a) => bookedMap.set(a.time, a));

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

    return {
      doctor: doc,
      isOnLeave,
      isUnavailable,
      isWorkingDay,
      bookedSlots: slotDetails.filter((s) => s.status === 'Booked').map((s) => s.time),
      availableSlots: slotDetails.filter((s) => s.status === 'Available').map((s) => s.time),
      slotDetails,
    };
  }, [doctors, appointments]);

  const fetchDoctorAvailability = useCallback(async (doctorIdOrName, isoDate) => {
    return hmsApi.getDoctorAvailability(doctorIdOrName, isoDate);
  }, []);

  const fetchPatientProfile = useCallback(async (patientIdOrCode) => {
    const res = await hmsApi.getPatientProfile(patientIdOrCode);
    if (!res.ok) {
      showToast(res.error || 'Could not load complete patient profile.', 'error');
    }
    return res;
  }, [showToast]);

  // --- Patients & Clinical CRUD ---
  const addPatient = useCallback(async (data) => {
    const res = await hmsApi.createPatient({
      id: data.id,
      name: data.name,
      age: Number(data.age),
      gender: data.gender,
      blood: data.blood,
      email: data.email,
      phone: data.phone,
      address: data.address,
      condition: data.condition,
      doctor: data.doctor,
      admitted: data.admitted,
      status: data.status,
    });
    if (!res.ok) {
      showToast(res.error || 'Could not create patient.', 'error');
      return null;
    }
    await Promise.all([
      hmsApi.getPatients().then((r) => r.ok && setPatients(r.data)),
      hmsApi.getNotifications().then((r) => r.ok && setNotificationsList(r.data)),
    ]);
    showToast(`Patient ${res.data.name} saved.`);
    return res.data;
  }, [showToast]);

  const updatePatient = useCallback(async (id, updates) => {
    const res = await hmsApi.updatePatient(id, {
      ...updates,
      ...(updates.age !== undefined ? { age: Number(updates.age) } : {}),
    });
    if (!res.ok) {
      showToast(res.error || 'Could not update patient.', 'error');
      return { ok: false, error: res.error };
    }
    setPatients((prev) => prev.map((p) => (p.id === id || p.objectId === id ? res.data : p)));
    showToast('Patient record updated.');
    return { ok: true, data: res.data };
  }, [showToast]);

  const deletePatient = useCallback(async (id) => {
    const res = await hmsApi.deletePatient(id);
    if (!res.ok) {
      showToast(res.error || 'Permission denied.', 'error');
      return { ok: false, error: res.error };
    }
    setPatients((prev) => prev.filter((p) => p.id !== id && p.objectId !== id));
    showToast('Patient record deactivated.', 'info');
    return { ok: true };
  }, [showToast]);

  const addMedicalHistory = useCallback(async (entry) => {
    const targetPatient = patients.find((p) => p.name === entry.patient);
    const id = entry.patientId || targetPatient?.id || entry.patient;
    const res = await hmsApi.addMedicalHistory(id, {
      diagnosis: entry.diagnosis,
      notes: entry.notes,
      date: entry.date,
    });
    if (!res.ok) {
      showToast(res.error || 'Only authorized doctors/admins can add medical notes.', 'error');
      return { ok: false, error: res.error };
    }
    const listRes = await hmsApi.getPatients();
    if (listRes.ok && Array.isArray(listRes.data)) setPatients(listRes.data);
    showToast('Consultation note added.');
    return { ok: true, data: res.data };
  }, [patients, showToast]);

  const addPrescription = useCallback(async (entry) => {
    const res = await hmsApi.addPrescription({
      patientIdOrName: entry.patientId || entry.patient,
      doctorIdOrName: entry.doctor,
      medicine: entry.medicine,
      dosage: entry.dosage,
      duration: entry.duration,
      date: entry.date,
    });
    if (!res.ok) {
      showToast(res.error || 'Only authorized doctors/admins can prescribe medicines.', 'error');
      return { ok: false, error: res.error };
    }
    setPrescriptions((prev) => [res.data, ...prev]);
    showToast('Prescription added to patient record.');
    return { ok: true, data: res.data };
  }, [showToast]);

  const addVitalRecord = useCallback(async (entry) => {
    const targetPatient = patients.find((p) => p.name === entry.patient);
    const id = entry.patientId || targetPatient?.id || entry.patient;
    const res = await hmsApi.addVitalRecord(id, {
      bloodPressure: entry.bp,
      heartRate: entry.hr,
      temperature: entry.temp,
      spO2: entry.spo2,
      recordedAt: entry.recordedAt,
    });
    if (!res.ok) {
      showToast(res.error || 'Could not record vitals.', 'error');
      return { ok: false, error: res.error };
    }
    const listRes = await hmsApi.getPatients();
    if (listRes.ok && Array.isArray(listRes.data)) setPatients(listRes.data);
    showToast('Vitals recorded.');
    return { ok: true, data: res.data };
  }, [patients, showToast]);

  const addPatientDocument = useCallback(async (entry) => {
    const targetPatient = patients.find((p) => p.name === entry.patient);
    const id = entry.patientId || targetPatient?.id || entry.patient;
    const res = await hmsApi.addPatientDocument(id, {
      name: entry.name,
      category: entry.category,
      size: entry.size,
      uploadedAt: entry.uploadedAt,
    });
    if (!res.ok) {
      showToast(res.error || 'Could not attach document.', 'error');
      return { ok: false, error: res.error };
    }
    const listRes = await hmsApi.getPatients();
    if (listRes.ok && Array.isArray(listRes.data)) setPatients(listRes.data);
    showToast(`Document "${entry.name}" attached.`);
    return { ok: true, data: res.data };
  }, [patients, showToast]);

  // --- Doctors CRUD ---
  const addDoctor = useCallback(async (data) => {
    const res = await hmsApi.createDoctor(data);
    if (!res.ok) {
      showToast(res.error || 'Could not add doctor.', 'error');
      return { ok: false, error: res.error };
    }
    setDoctors((prev) => [res.data, ...prev]);
    await loadLoginMetadata();
    showToast(`${res.data.name} added.`);
    return { ok: true, data: res.data };
  }, [loadLoginMetadata, showToast]);

  const updateDoctor = useCallback(async (id, updates) => {
    const res = await hmsApi.updateDoctor(id, updates);
    if (!res.ok) {
      showToast(res.error || 'Only Administrators can update doctor profiles.', 'error');
      return { ok: false, error: res.error };
    }
    setDoctors((prev) => prev.map((d) => (d.id === id || d.objectId === id ? res.data : d)));
    showToast('Doctor availability & profile updated.');
    return { ok: true, data: res.data };
  }, [showToast]);

  const deleteDoctor = useCallback(async (id) => {
    const res = await hmsApi.deleteDoctor(id);
    if (!res.ok) {
      showToast(res.error || 'Permission denied.', 'error');
      return { ok: false, error: res.error };
    }
    setDoctors((prev) => prev.filter((d) => d.id !== id && d.objectId !== id));
    await loadLoginMetadata();
    showToast('Doctor removed.', 'info');
    return { ok: true };
  }, [loadLoginMetadata, showToast]);

  // --- Staff CRUD ---
  const addStaff = useCallback(async (data) => {
    const res = await hmsApi.createStaff(data);
    if (!res.ok) {
      showToast(res.error || 'Could not add staff member.', 'error');
      return { ok: false, error: res.error };
    }
    setStaff((prev) => [res.data, ...prev]);
    await Promise.all([
      loadLoginMetadata(),
      hmsApi.getNotifications().then((n) => n.ok && setNotificationsList(n.data)),
    ]);
    showToast(`${res.data.name} added to Staff directory.`);
    return { ok: true, data: res.data };
  }, [loadLoginMetadata, showToast]);

  const updateStaff = useCallback(async (id, updates) => {
    const res = await hmsApi.updateStaff(id, updates);
    if (!res.ok) {
      showToast(res.error || 'Permission denied.', 'error');
      return { ok: false, error: res.error };
    }
    setStaff((prev) => prev.map((s) => (s.id === id || s.objectId === id ? res.data : s)));
    await loadLoginMetadata();
    showToast('Staff record updated.');
    return { ok: true, data: res.data };
  }, [loadLoginMetadata, showToast]);

  const deleteStaff = useCallback(async (id) => {
    const res = await hmsApi.deleteStaff(id);
    if (!res.ok) {
      showToast(res.error || 'Permission denied.', 'error');
      return { ok: false, error: res.error };
    }
    setStaff((prev) => prev.filter((s) => s.id !== id && s.objectId !== id));
    await loadLoginMetadata();
    showToast('Staff member removed.', 'info');
    return { ok: true };
  }, [loadLoginMetadata, showToast]);

  // --- Appointments CRUD ---
  const bookAppointment = useCallback(async (data) => {
    const res = await hmsApi.bookAppointment({
      id: data.id,
      patient: data.patient,
      doctor: data.doctor,
      department: data.department,
      date: data.date,
      time: data.time,
      type: data.type,
      reason: data.reason,
      status: data.status,
      assignDoctorToPatient: Boolean(data.assignDoctorToPatient),
    });
    if (!res.ok) {
      showToast(res.error || 'Could not schedule appointment.', 'error');
      return { ok: false, error: res.error };
    }
    const refreshTasks = [
      hmsApi.getAppointments().then((r) => r.ok && setAppointments(r.data)),
      hmsApi.getNotifications().then((r) => r.ok && setNotificationsList(r.data)),
    ];
    if (data.assignDoctorToPatient) {
      refreshTasks.push(hmsApi.getPatients().then((r) => r.ok && setPatients(r.data)));
    }
    await Promise.all(refreshTasks);
    showToast('Appointment booked successfully.');
    return { ok: true, appointment: res.data };
  }, [showToast]);

  const updateAppointment = useCallback(async (id, updates) => {
    const res = updates.status === 'Cancelled' && Object.keys(updates).length === 1
      ? await hmsApi.cancelAppointment(id)
      : await hmsApi.updateAppointment(id, updates);

    if (!res.ok) {
      showToast(res.error || 'Could not update appointment.', 'error');
      return { ok: false, error: res.error };
    }
    setAppointments((prev) => prev.map((a) => (a.id === id || a.objectId === id ? res.data : a)));
    showToast('Appointment updated.');
    return { ok: true, data: res.data };
  }, [showToast]);

  // --- Admissions CRUD ---
  const admitPatient = useCallback(async (data) => {
    const res = await hmsApi.admitPatient({
      id: data.id,
      patient: data.patient,
      doctor: data.doctor,
      condition: data.condition,
      admissionCategory: data.admissionCategory,
      department: data.department,
      room: data.room,
      bed: data.bed,
      admitted: data.admitted,
      days: Number(data.days || 1),
      status: data.status,
    });
    if (!res.ok) {
      showToast(res.error || 'Could not admit patient.', 'error');
      return { ok: false, error: res.error };
    }
    setAdmissions((prev) => [res.data, ...prev]);
    showToast(`${res.data.patient} admitted to ${res.data.admissionCategory}.`);
    return { ok: true, data: res.data };
  }, [showToast]);

  const updateAdmission = useCallback(async (id, updates) => {
    const res = updates.status === 'Discharged'
      ? await hmsApi.dischargePatient(id, { dischargeDate: updates.dischargeDate, dischargeNotes: updates.dischargeNotes })
      : await hmsApi.updateAdmission(id, { ...updates, ...(updates.days !== undefined ? { days: Number(updates.days) } : {}) });

    if (!res.ok) {
      showToast(res.error || 'Could not update admission.', 'error');
      return { ok: false, error: res.error };
    }
    setAdmissions((prev) => prev.map((a) => (a.id === id || a.objectId === id ? res.data : a)));
    showToast(updates.status === 'Discharged' ? 'Patient discharged.' : 'Admission updated.');
    return { ok: true, data: res.data };
  }, [showToast]);

  // --- Billing CRUD ---
  const createInvoice = useCallback(async (data) => {
    const res = await hmsApi.createInvoice(data);
    if (!res.ok) {
      showToast(res.error || 'Could not save invoice.', 'error');
      return { ok: false, error: res.error };
    }
    await Promise.all([
      hmsApi.getInvoices().then((r) => r.ok && setInvoices(r.data)),
      hmsApi.getPayments().then((r) => r.ok && setPayments(r.data)),
      hmsApi.getNotifications().then((r) => r.ok && setNotificationsList(r.data)),
    ]);
    showToast('Invoice saved.');
    return { ok: true, data: res.data };
  }, [showToast]);

  const updateInvoice = useCallback(async (invoiceId, updates) => {
    const res = await hmsApi.updateInvoice(invoiceId, updates);
    if (!res.ok) {
      showToast(res.error || 'Could not update invoice.', 'error');
      return { ok: false, error: res.error };
    }
    setInvoices((prev) => prev.map((inv) => (inv.invoice === invoiceId ? res.data : inv)));
    showToast(`Invoice ${invoiceId} updated.`);
    return { ok: true, data: res.data };
  }, [showToast]);

  const recordPayment = useCallback(async (invoiceId, paymentDto) => {
    const res = await hmsApi.recordPayment(invoiceId, paymentDto);
    if (!res.ok) {
      showToast(res.error || 'Could not record payment.', 'error');
      return { ok: false, error: res.error };
    }
    await Promise.all([
      hmsApi.getInvoices().then((r) => r.ok && setInvoices(r.data)),
      hmsApi.getPayments().then((r) => r.ok && setPayments(r.data)),
    ]);
    showToast(`Payment recorded for ${invoiceId}.`);
    return { ok: true, data: res.data };
  }, [showToast]);

  // --- Pharmacy CRUD ---
  const addDrug = useCallback(async (data) => {
    const res = await hmsApi.addMedicine({
      id: data.id,
      name: data.name,
      category: data.category,
      batchNumber: data.batchNumber,
      stock: Number(data.stock),
      reorder: Number(data.reorder),
      expiry: data.expiry,
      supplier: data.supplier,
      price: Number(data.price),
    });
    if (!res.ok) {
      showToast(res.error || 'Could not add medicine.', 'error');
      return { ok: false, error: res.error };
    }
    setPharmacy((prev) => [res.data, ...prev]);
    showToast(`${res.data.name} added to inventory.`);
    return { ok: true, data: res.data };
  }, [showToast]);

  const updateDrug = useCallback(async (id, updates) => {
    const existing = pharmacy.find((d) => d.id === id);
    const isStockOnly = updates.stock !== undefined && Object.keys(updates).every((k) => k === 'stock' || k === 'status' || k === 'reorder');
    const res = isStockOnly
      ? await hmsApi.adjustMedicineStock(id, Number(updates.stock), updates.reorder !== undefined ? Number(updates.reorder) : undefined)
      : await hmsApi.updateMedicine(id, {
          name: updates.name ?? existing?.name ?? '',
          category: updates.category ?? existing?.category ?? '',
          batchNumber: updates.batchNumber ?? existing?.batchNumber ?? '',
          stock: Number(updates.stock ?? existing?.stock ?? 0),
          reorder: Number(updates.reorder ?? existing?.reorder ?? 0),
          expiry: updates.expiry ?? existing?.expiry ?? '',
          supplier: updates.supplier ?? existing?.supplier ?? '',
          price: Number(updates.price ?? existing?.price ?? 0),
        });
    if (!res.ok) {
      showToast(res.error || 'Could not update medicine.', 'error');
      return { ok: false, error: res.error };
    }
    setPharmacy((prev) => prev.map((d) => (d.id === id ? res.data : d)));
    showToast('Drug record updated.');
    return { ok: true, data: res.data };
  }, [pharmacy, showToast]);

  const deleteDrug = useCallback(async (id) => {
    const res = await hmsApi.deleteMedicine(id);
    if (!res.ok) {
      showToast(res.error || 'Permission denied.', 'error');
      return { ok: false, error: res.error };
    }
    setPharmacy((prev) => prev.filter((d) => d.id !== id));
    showToast('Drug deleted from inventory.', 'info');
    return { ok: true };
  }, [showToast]);

  // --- Laboratory CRUD ---
  const addLabRequest = useCallback(async (data) => {
    const res = await hmsApi.createLabRequest(data);
    if (!res.ok) {
      showToast(res.error || 'Could not create lab request.', 'error');
      return { ok: false, error: res.error };
    }
    setLabRequests((prev) => [res.data, ...prev]);
    showToast(`Lab request for ${res.data.patient} created.`);
    return { ok: true, data: res.data };
  }, [showToast]);

  const updateLabRequest = useCallback(async (id, updates) => {
    const isStatusOnly = updates.status && Object.keys(updates).length === 1;
    const res = isStatusOnly
      ? await hmsApi.updateLabStatus(id, updates.status)
      : await hmsApi.updateLabRequest(id, updates);

    if (!res.ok) {
      showToast(res.error || 'Could not update laboratory request.', 'error');
      return { ok: false, error: res.error };
    }
    setLabRequests((prev) => prev.map((r) => (r.id === id ? res.data : r)));
    showToast(`Lab request ${id} updated.`);
    return { ok: true, data: res.data };
  }, [showToast]);

  // --- Settings ---
  const updateSettings = useCallback(async (section, updates) => {
    const nextSettings = {
      ...settings,
      [section]: {
        ...settings[section],
        ...updates,
      },
    };
    setSettings(nextSettings);

    if (section !== 'profile') {
      const res = await hmsApi.updateSettings({
        hospital: nextSettings.hospital,
        preferences: nextSettings.preferences,
        security: nextSettings.security,
      });
      if (!res.ok) {
        showToast(res.error || 'Could not save settings.', 'error');
        return { ok: false, error: res.error };
      }
      setSettings((prev) => ({
        ...prev,
        hospital: res.data.hospital,
        preferences: res.data.preferences,
        security: res.data.security,
      }));
    }
    showToast('Settings saved.');
    return { ok: true };
  }, [settings, showToast]);

  // --- Notifications ---
  const markNotificationRead = useCallback(async (id) => {
    setNotificationsList((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    await hmsApi.markNotificationRead(id);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    setNotificationsList((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await hmsApi.markAllNotificationsRead();
  }, []);

  // --- Derived projections matching existing UI pages cleanly ---
  const medicalHistory = useMemo(
    () => patients.flatMap((p) => (p.medicalHistory || []).map((h) => ({
      id: h.id,
      patient: p.name,
      date: h.date,
      doctor: h.doctorName || p.doctor,
      diagnosis: h.diagnosis,
      notes: h.notes,
    }))),
    [patients]
  );

  const vitals = useMemo(
    () => patients.flatMap((p) => (p.vitals || []).map((v) => ({
      id: v.id,
      patient: p.name,
      recordedAt: v.recordedAt,
      bp: v.bloodPressure,
      hr: v.heartRate,
      temp: v.temperature,
      spo2: v.SpO2 || v.spO2,
    }))),
    [patients]
  );

  const patientDocuments = useMemo(
    () => patients.flatMap((p) => (p.documents || []).map((d) => ({
      id: d.id,
      patient: p.name,
      name: d.name,
      category: d.category,
      uploadedAt: d.uploadedAt,
      size: d.size,
    }))),
    [patients]
  );

  const wardOccupancy = useMemo(() => {
    return WARD_CAPACITIES.map((w) => {
      const liveCurrent = admissions.filter((a) => a.status !== 'Discharged' && a.ward === w.label).length;
      return { ...w, current: Math.min(w.total, liveCurrent) };
    });
  }, [admissions]);

  const dashboardStats = useMemo(() => {
    const activeDocs = doctors.filter((d) => d.status === 'Available').length;
    const onLeaveDocs = doctors.filter((d) => d.status === 'On Leave' || d.leaveStatus === 'On Leave').length;
    const activeApts = appointments.filter((a) => a.status !== 'Cancelled');
    const pendingApts = activeApts.filter((a) => a.status === 'Scheduled' || a.status === 'In Progress').length;
    const totalRevenue = invoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0);

    return [
      {
        label: 'TOTAL PATIENTS',
        value: patients.length.toLocaleString('en-IN'),
        trend: `${patients.filter((p) => p.status === 'Active' || p.status === 'Critical').length} active`,
        accent: 'blue',
        targetPage: 'Patients',
      },
      {
        label: 'ACTIVE DOCTORS',
        value: String(activeDocs),
        trend: `${onLeaveDocs} on leave`,
        accent: 'purple',
        targetPage: 'Doctors',
      },
      {
        label: "TODAY'S APPOINTMENTS",
        value: String(activeApts.length),
        trend: `${pendingApts} pending`,
        accent: 'orange',
        targetPage: 'Appointments',
      },
      {
        label: 'MONTHLY REVENUE',
        value: formatINR(totalRevenue),
        trend: `${invoices.length} invoices`,
        accent: 'green',
        targetPage: 'Billing',
      },
    ];
  }, [patients, doctors, appointments, invoices]);

  const recentPatients = useMemo(
    () => patients.slice(0, 4).map((p) => ({
      id: p.id,
      initials: p.initials || getInitials(p.name),
      name: p.name,
      condition: p.condition || 'Consultation',
      doctor: p.doctor || '—',
      date: p.admitted || '—',
      status: p.status,
    })),
    [patients]
  );

  const liveAlerts = useMemo(() => {
    const items = [];
    const allowed = new Set(permissions.pages);

    if (allowed.has('Pharmacy')) {
      pharmacy
        .filter((d) => Number(d.stock) <= Number(d.reorder))
        .forEach((d) => items.push({ type: 'warning', text: `${d.name} — low stock (${d.stock} units)`, targetPage: 'Pharmacy' }));
    }
    if (allowed.has('Admissions')) {
      const crit = admissions.filter((a) => a.status === 'Critical');
      if (crit.length > 0) items.push({ type: 'danger', text: `${crit[0].patient} — critical vitals`, targetPage: 'Admissions' });
    }
    if (allowed.has('Laboratory')) {
      const openLabs = labRequests.filter((l) => l.status !== 'Completed');
      if (openLabs.length > 0) items.push({ type: 'info', text: `${openLabs.length} lab reports in workflow`, targetPage: 'Laboratory' });
    }
    return items.slice(0, 4);
  }, [permissions.pages, pharmacy, admissions, labRequests]);

  const notifications = useMemo(() => {
    const items = notificationsList.map((n) => ({
      id: n.id,
      title: n.title,
      description: n.description,
      time: n.time,
      page: n.page,
      severity: n.severity || 'info',
      read: Boolean(n.isRead),
    }));
    return items;
  }, [notificationsList]);

  const availableLoginAccounts = useMemo(
    () => loginAccounts.filter((a) => a.status === 'Active'),
    [loginAccounts]
  );

  const value = useMemo(
    () => ({
      patients,
      visiblePatients: patients,
      doctors,
      staff,
      visibleStaff: staff,
      departments,
      appointments,
      visibleAppointments: appointments,
      admissions,
      visibleAdmissions: admissions,
      invoices,
      visibleInvoices: invoices,
      payments,
      pharmacy,
      labRequests,
      visibleLabRequests: labRequests,
      prescriptions,
      medicalHistory,
      vitals,
      patientDocuments,
      settings,
      availableLoginAccounts,
      currentUser,
      role,
      permissions,
      isLoading,
      apiError,
      activeNav,
      setActiveNav,
      navigateTo,
      focusedRecord,
      setFocusedRecord,
      toast,
      showToast,
      authenticate,
      logout,
      resetAccountPassword,
      toggleAccountStatus,
      getDoctorScheduleInfo,
      fetchDoctorAvailability,
      fetchPatientProfile,
      refreshAllData,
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
      recordPayment,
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
      patients,
      doctors,
      staff,
      departments,
      appointments,
      admissions,
      invoices,
      payments,
      pharmacy,
      labRequests,
      prescriptions,
      medicalHistory,
      vitals,
      patientDocuments,
      settings,
      availableLoginAccounts,
      currentUser,
      role,
      permissions,
      isLoading,
      apiError,
      activeNav,
      navigateTo,
      focusedRecord,
      toast,
      showToast,
      authenticate,
      logout,
      resetAccountPassword,
      toggleAccountStatus,
      getDoctorScheduleInfo,
      fetchDoctorAvailability,
      fetchPatientProfile,
      refreshAllData,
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
      recordPayment,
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
