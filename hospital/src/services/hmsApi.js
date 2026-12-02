import { apiRequest } from './apiClient';

export const hmsApi = {
  // Public & Auth
  getPublicBranding: () => apiRequest('/settings/public', { skipAuth: true }),
  getLoginDirectory: () => apiRequest('/auth/accounts', { skipAuth: true }),
  login: (credentials) => apiRequest('/auth/login', { method: 'POST', body: credentials, skipAuth: true }),
  getMe: () => apiRequest('/auth/me'),
  resetPassword: (payload) => apiRequest('/auth/reset-password', { method: 'POST', body: payload }),
  updateAccountStatus: (linkedId, status) =>
    apiRequest(`/auth/accounts/${encodeURIComponent(linkedId)}/status`, {
      method: 'PATCH',
      body: { status },
    }),

  // Departments
  getDepartments: () => apiRequest('/departments'),

  // Patients
  getPatients: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.query) qs.set('query', params.query);
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/patients${suffix}`);
  },
  getPatientProfile: (id) => apiRequest(`/patients/${encodeURIComponent(id)}/profile`),
  createPatient: (dto) => apiRequest('/patients', { method: 'POST', body: dto }),
  updatePatient: (id, dto) => apiRequest(`/patients/${encodeURIComponent(id)}`, { method: 'PUT', body: dto }),
  deletePatient: (id) => apiRequest(`/patients/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  addMedicalHistory: (patientId, dto) =>
    apiRequest(`/patients/${encodeURIComponent(patientId)}/medical-history`, { method: 'POST', body: dto }),
  addVitalRecord: (patientId, dto) =>
    apiRequest(`/patients/${encodeURIComponent(patientId)}/vitals`, { method: 'POST', body: dto }),
  addPatientDocument: (patientId, dto) =>
    apiRequest(`/patients/${encodeURIComponent(patientId)}/documents`, { method: 'POST', body: dto }),
  getPrescriptions: () => apiRequest('/patients/prescriptions'),
  addPrescription: (dto) => apiRequest('/patients/prescriptions', { method: 'POST', body: dto }),

  // Doctors
  getDoctors: () => apiRequest('/doctors'),
  getDoctorAvailability: (doctorIdOrName, date) =>
    apiRequest(`/doctors/${encodeURIComponent(doctorIdOrName)}/availability${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  createDoctor: (dto) => apiRequest('/doctors', { method: 'POST', body: dto }),
  updateDoctor: (id, dto) => apiRequest(`/doctors/${encodeURIComponent(id)}`, { method: 'PUT', body: dto }),
  deleteDoctor: (id) => apiRequest(`/doctors/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  updateDoctorWorkingHours: (id, dto) =>
    apiRequest(`/doctors/${encodeURIComponent(id)}/working-hours`, { method: 'PUT', body: dto }),
  addDoctorLeave: (id, dto) =>
    apiRequest(`/doctors/${encodeURIComponent(id)}/leaves`, { method: 'POST', body: dto }),

  // Staff
  getStaff: () => apiRequest('/staff'),
  createStaff: (dto) => apiRequest('/staff', { method: 'POST', body: dto }),
  updateStaff: (id, dto) => apiRequest(`/staff/${encodeURIComponent(id)}`, { method: 'PUT', body: dto }),
  deleteStaff: (id) => apiRequest(`/staff/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Appointments
  getAppointments: () => apiRequest('/appointments'),
  checkAppointmentSlots: (doctorId, date) =>
    apiRequest(`/appointments/slots?doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(date)}`),
  bookAppointment: (dto) => apiRequest('/appointments', { method: 'POST', body: dto }),
  updateAppointment: (id, dto) =>
    apiRequest(`/appointments/${encodeURIComponent(id)}`, { method: 'PUT', body: dto }),
  cancelAppointment: (id) =>
    apiRequest(`/appointments/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),

  // Admissions
  getAdmissions: () => apiRequest('/admissions'),
  admitPatient: (dto) => apiRequest('/admissions', { method: 'POST', body: dto }),
  updateAdmission: (id, dto) =>
    apiRequest(`/admissions/${encodeURIComponent(id)}`, { method: 'PUT', body: dto }),
  dischargePatient: (id, dto) =>
    apiRequest(`/admissions/${encodeURIComponent(id)}/discharge`, { method: 'POST', body: dto }),

  // Billing
  getInvoices: () => apiRequest('/billing/invoices'),
  getPendingInvoices: () => apiRequest('/billing/invoices/pending'),
  createInvoice: (dto) => apiRequest('/billing/invoices', { method: 'POST', body: dto }),
  updateInvoice: (id, dto) =>
    apiRequest(`/billing/invoices/${encodeURIComponent(id)}`, { method: 'PUT', body: dto }),
  cancelInvoice: (id) =>
    apiRequest(`/billing/invoices/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getPayments: () => apiRequest('/billing/payments'),
  recordPayment: (invoiceId, dto) =>
    apiRequest(`/billing/invoices/${encodeURIComponent(invoiceId)}/payments`, { method: 'POST', body: dto }),

  // Pharmacy
  getMedicines: () => apiRequest('/pharmacy/medicines'),
  getLowStockMedicines: () => apiRequest('/pharmacy/medicines/low-stock'),
  addMedicine: (dto) => apiRequest('/pharmacy/medicines', { method: 'POST', body: dto }),
  updateMedicine: (id, dto) =>
    apiRequest(`/pharmacy/medicines/${encodeURIComponent(id)}`, { method: 'PUT', body: dto }),
  adjustMedicineStock: (id, stock, reorder) =>
    apiRequest(`/pharmacy/medicines/${encodeURIComponent(id)}/stock`, {
      method: 'PATCH',
      body: { stock, ...(reorder !== undefined ? { reorder } : {}) },
    }),
  deleteMedicine: (id) =>
    apiRequest(`/pharmacy/medicines/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Laboratory
  getLabRequests: () => apiRequest('/laboratory/requests'),
  createLabRequest: (dto) => apiRequest('/laboratory/requests', { method: 'POST', body: dto }),
  updateLabRequest: (id, dto) =>
    apiRequest(`/laboratory/requests/${encodeURIComponent(id)}`, { method: 'PUT', body: dto }),
  updateLabStatus: (id, status) =>
    apiRequest(`/laboratory/requests/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
    }),
  uploadLabReport: (id, dto) =>
    apiRequest(`/laboratory/requests/${encodeURIComponent(id)}/report`, { method: 'POST', body: dto }),

  // Reports
  getReportSummary: (fromDate, toDate) => {
    const qs = new URLSearchParams();
    if (fromDate) qs.set('fromDate', fromDate);
    if (toDate) qs.set('toDate', toDate);
    return apiRequest(`/reports/summary${qs.toString() ? `?${qs.toString()}` : ''}`);
  },

  // Notifications
  getNotifications: () => apiRequest('/notifications'),
  markNotificationRead: (id) =>
    apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    apiRequest('/notifications/read-all', { method: 'POST' }),

  // Settings
  getSettings: () => apiRequest('/settings'),
  updateSettings: (dto) => apiRequest('/settings', { method: 'PUT', body: dto }),
};
