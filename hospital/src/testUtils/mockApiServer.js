import { resolveStaffRole, ROLE_PERMISSIONS } from '../context/HospitalContext';

export function createMockApiFetch() {
  let activeToken = '';
  const passwords = new Map();

  const settings = {
    hospital: {
      name: 'Medix HMS',
      address: '42 Greenview Medical Avenue, Bengaluru 560001',
      phone: '+91 80 4120 8890',
      email: 'care@medixhospital.in',
      logoText: '❤',
    },
    preferences: {
      currency: 'INR',
      currencySymbol: '₹',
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

  const departments = [
    'General Medicine', 'Cardiology', 'Neurology', 'Orthopedics',
    'Pediatrics', 'Gynecology', 'Dermatology', 'ENT',
    'Ophthalmology', 'General Surgery', 'Emergency', 'Oncology',
  ];

  const doctors = [
    { id: 'DOC-001', initials: 'CW', name: 'Dr. Chen Wei', specialty: 'Cardiology', department: 'Cardiology', status: 'Available', days: 'Mon-Sat', workingHours: '09:00 AM - 05:00 PM', leaveStatus: 'Active', leaveNote: '', phone: '+91 98801 44200', email: 'chen.wei@medixhospital.in', room: 'OPD-201', experience: '12 yrs', loginStatus: 'Active' },
    { id: 'DOC-002', initials: 'PN', name: 'Dr. Priya Nair', specialty: 'Internal Medicine', department: 'General Medicine', status: 'Available', days: 'Mon-Sat', workingHours: '09:00 AM - 04:30 PM', leaveStatus: 'Active', leaveNote: '', phone: '+91 98801 44319', email: 'priya.nair@medixhospital.in', room: 'OPD-202', experience: '8 yrs', loginStatus: 'Active' },
    { id: 'DOC-003', initials: 'JO', name: 'Dr. James Osei', specialty: 'Neurology', department: 'Neurology', status: 'Available', days: 'Tue-Sat', workingHours: '09:30 AM - 05:30 PM', leaveStatus: 'Active', leaveNote: '', phone: '+91 98801 44438', email: 'james.osei@medixhospital.in', room: 'OPD-203', experience: '15 yrs', loginStatus: 'Active' },
    { id: 'DOC-004', initials: 'FA', name: 'Dr. Fatima Al-Rashid', specialty: 'Orthopedics', department: 'Orthopedics', status: 'On Leave', days: 'Mon-Fri', workingHours: '09:00 AM - 04:00 PM', leaveStatus: 'On Leave', leaveNote: 'Medical Conference (Sep 11 - Sep 15)', phone: '+91 98801 44557', email: 'fatima.rashid@medixhospital.in', room: 'OPD-204', experience: '10 yrs', loginStatus: 'Active' },
    { id: 'DOC-005', initials: 'YT', name: 'Dr. Yuki Tanaka', specialty: 'Pediatrics', department: 'Pediatrics', status: 'Available', days: 'Mon-Fri', workingHours: '09:00 AM - 05:00 PM', leaveStatus: 'Active', leaveNote: '', phone: '+91 98801 44676', email: 'yuki.tanaka@medixhospital.in', room: 'OPD-205', experience: '6 yrs', loginStatus: 'Active' },
  ];

  const staff = [
    { id: 'STF-001', initials: 'AD', name: 'Ananya Deshmukh', department: 'Reception', designation: 'Receptionist', phone: '+91 98451 11201', email: 'ananya.d@medixhospital.in', joiningDate: 'Mar 12, 2024', employmentStatus: 'Active', loginStatus: 'Active', roleKey: 'Receptionist', photo: '' },
    { id: 'STF-002', initials: 'KM', name: 'Kavitha Menon', department: 'Nursing', designation: 'Head Nurse', assignedWard: 'General Ward', phone: '+91 98451 11202', email: 'kavitha.m@medixhospital.in', joiningDate: 'Jan 08, 2023', employmentStatus: 'Active', loginStatus: 'Active', roleKey: 'Nursing', photo: '' },
    { id: 'STF-003', initials: 'RR', name: 'Raghavendra Rao', department: 'Other Departments', designation: 'Laboratory Staff', phone: '+91 98451 11203', email: 'raghav.lab@medixhospital.in', joiningDate: 'Jul 19, 2024', employmentStatus: 'Active', loginStatus: 'Active', roleKey: 'Laboratory', photo: '' },
    { id: 'STF-004', initials: 'SK', name: 'Sneha Kulkarni', department: 'Finance', designation: 'Billing Staff', phone: '+91 98451 11204', email: 'sneha.billing@medixhospital.in', joiningDate: 'Nov 02, 2023', employmentStatus: 'Active', loginStatus: 'Active', roleKey: 'Billing', photo: '' },
    { id: 'STF-005', initials: 'VJ', name: 'Vikram Joshi', department: 'Human Resources', designation: 'HR Manager', phone: '+91 98451 11205', email: 'vikram.hr@medixhospital.in', joiningDate: 'May 14, 2022', employmentStatus: 'Active', loginStatus: 'Active', roleKey: 'HR', photo: '' },
    { id: 'STF-007', initials: 'RG', name: 'Ramesh Gowda', department: 'Hospital Operations', designation: 'Cleaner', phone: '+91 98451 11207', email: 'ramesh.ops@medixhospital.in', joiningDate: 'Aug 05, 2024', employmentStatus: 'Active', loginStatus: 'Active', roleKey: 'Housekeeping', photo: '' },
  ];

  const users = [
    { userId: 'U-ADMIN', id: 'ACC-ADMIN', name: 'James Dawson', email: 'admin@medixhospital.com', role: 'Administrator', department: 'Administration', designation: 'Hospital Administrator', linkedId: 'ADMIN-001', status: 'Active' },
    { userId: 'U-MGR', id: 'ACC-MGR', name: 'Priya Deshpande', email: 'manager@medixhospital.com', role: 'Manager', department: 'Administration', designation: 'Hospital Operations Manager', linkedId: 'MGR-001', status: 'Active' },
    ...doctors.map((d) => ({ userId: `U-${d.id}`, id: `ACC-${d.id}`, name: d.name, email: d.email, role: 'Doctor', department: d.department, designation: d.specialty, linkedId: d.id, status: d.loginStatus })),
    ...staff.map((s) => ({ userId: `U-${s.id}`, id: `ACC-${s.id}`, name: s.name, email: s.email, role: s.roleKey, department: s.department, designation: s.designation, assignedWard: s.assignedWard || '', linkedId: s.id, status: s.loginStatus })),
  ];
  users.forEach((u) => passwords.set(u.email.toLowerCase(), 'Medix@2026'));

  const patients = [
    {
      id: 'P-001', initials: 'MS', name: 'Margaret Sullivan', email: 'm.sullivan@email.com', age: '54', gender: 'Female', blood: 'A+', condition: 'Hypertension', doctor: 'Dr. Chen Wei', admitted: 'Sep 3, 2026', status: 'Active',
      medicalHistory: [{ id: 'MH-101', date: 'Sep 3, 2026', doctorName: 'Dr. Chen Wei', diagnosis: 'Stage 1 Hypertension', notes: 'BP 146/92 mmHg.' }],
      vitals: [{ id: 'VIT-101', recordedAt: 'Sep 10, 2026', bloodPressure: '138/86', heartRate: '76 bpm', temperature: '98.4 °F', spO2: '99%' }],
      documents: [{ id: 'DOCU-101', name: 'ecg-baseline-report.pdf', category: 'Cardiology', uploadedAt: 'Sep 3, 2026', size: '240 KB' }],
    },
    { id: 'P-002', initials: 'RK', name: 'Robert Kauffman', email: 'r.kauffman@email.com', age: '67', gender: 'Male', blood: 'O-', condition: 'Diabetes Type II', doctor: 'Dr. Priya Nair', admitted: 'Sep 5, 2026', status: 'Active', medicalHistory: [], vitals: [], documents: [] },
    { id: 'P-004', initials: 'DH', name: 'David Hernandez', email: 'd.hernandez@email.com', age: '45', gender: 'Male', blood: 'AB+', condition: 'Cardiac Arrhythmia', doctor: 'Dr. Chen Wei', admitted: 'Sep 1, 2026', status: 'Active', medicalHistory: [], vitals: [], documents: [] },
  ];

  const appointments = [
    { id: 'APT-201', patient: 'Margaret Sullivan', doctor: 'Dr. Chen Wei', department: 'Cardiology', date: 'Sep 12, 2026', isoDate: '2026-09-12', time: '09:30 AM', type: 'Follow-up', status: 'Confirmed' },
    { id: 'APT-202', patient: 'Robert Kauffman', doctor: 'Dr. Priya Nair', department: 'General Medicine', date: 'Sep 12, 2026', isoDate: '2026-09-12', time: '11:00 AM', type: 'Consultation', status: 'Confirmed' },
    { id: 'APT-203', patient: 'Aisha Thompson', doctor: 'Dr. James Osei', department: 'Neurology', date: 'Sep 12, 2026', isoDate: '2026-09-12', time: '02:00 PM', type: 'Emergency', status: 'In Progress' },
    { id: 'APT-205', patient: 'David Hernandez', doctor: 'Dr. Chen Wei', department: 'Cardiology', date: 'Sep 13, 2026', isoDate: '2026-09-13', time: '03:30 PM', type: 'Follow-up', status: 'Scheduled' },
  ];

  const admissions = [
    { id: 'ADM-101', patient: 'Margaret Sullivan', condition: 'Hypertension', ward: 'General', admissionCategory: 'Women Ward', department: 'Cardiology', room: 'R-201', bed: 'B-10', doctor: 'Dr. Chen Wei', admitted: 'Sep 3, 2026', days: '10', status: 'Active' },
  ];

  const invoices = [
    { invoice: 'INV-1041', patient: 'Margaret Sullivan', date: 'Sep 10, 2026', service: 'Cardiology Consultation', total: 480, insurance: 380, balance: 100, status: 'Partial', currency: 'INR' },
  ];
  const payments = [];

  const pharmacy = [
    { id: 'MED-01', name: 'Metformin 500mg', category: 'Antidiabetic', stock: 842, reorder: 200, expiry: 'Mar 2027', supplier: 'PharmaCorp', price: 0.45, status: 'Active', currency: 'INR' },
  ];

  const labRequests = [
    { id: 'LAB-505', patient: 'Margaret Sullivan', orderedBy: 'Dr. Chen Wei', test: 'Lipid Profile', category: 'Biochemistry', date: 'Sep 10, 2026', sampleDate: 'Sep 10, 2026', priority: 'Urgent', status: 'Pending', result: '-', reportFile: '' },
  ];

  const prescriptions = [];
  const notifications = [
    { id: 'NOTIF-1', title: 'Low Pharmacy Stock', description: 'Amlodipine 5mg — low stock', time: 'Just now', page: 'Pharmacy', severity: 'warning', isRead: false },
  ];

  const json = (status, data) => {
    const cloned = JSON.parse(JSON.stringify(data));
    return Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve(cloned),
    });
  };

  return async (url, init = {}) => {
    const cleanPath = String(url).replace(/^https?:\/\/[^/]+\/api/, '');
    const method = (init.method || 'GET').toUpperCase();
    const body = init.body ? JSON.parse(init.body) : {};
    const authHeader = init.headers?.Authorization || '';
    const tokenEmail = authHeader.replace('Bearer ', '') || activeToken;
    const currentUser = users.find((u) => `tok:${u.email}` === tokenEmail) || null;

    if (cleanPath === '/settings/public') return json(200, settings.hospital);
    if (cleanPath === '/auth/accounts') return json(200, users.filter((u) => u.status === 'Active'));
    if (cleanPath === '/auth/login' && method === 'POST') {
      const user = users.find((u) => u.email.toLowerCase() === String(body.email || '').toLowerCase());
      if (!user || passwords.get(user.email.toLowerCase()) !== body.password) {
        return json(401, { message: 'Invalid email or password.' });
      }
      if (user.status !== 'Active') {
        return json(403, { message: 'This login account is currently deactivated.' });
      }
      activeToken = `tok:${user.email}`;
      return json(200, { token: activeToken, user, permissions: ROLE_PERMISSIONS[user.role] });
    }
    if (cleanPath === '/auth/reset-password' && method === 'POST') {
      const user = users.find((u) => u.email.toLowerCase() === String(body.email || '').toLowerCase());
      if (!user) return json(404, { message: 'Email not found.' });
      passwords.set(user.email.toLowerCase(), body.newPassword);
      return json(200, { ok: true, message: `Password updated for ${user.email}.` });
    }

    if (!currentUser) return json(401, { message: 'Unauthorized' });

    if (cleanPath === '/auth/me') {
      return json(200, { user: currentUser, permissions: ROLE_PERMISSIONS[currentUser.role] });
    }

    const accStatusMatch = cleanPath.match(/^\/auth\/accounts\/([^/]+)\/status$/);
    if (accStatusMatch && method === 'PATCH') {
      const linked = decodeURIComponent(accStatusMatch[1]);
      users.forEach((u) => {
        if (u.linkedId === linked || u.id === linked) u.status = body.status;
      });
      staff.forEach((s) => {
        if (s.id === linked) s.loginStatus = body.status;
      });
      return json(200, { ok: true });
    }

    if (cleanPath === '/departments') return json(200, departments.map((n, i) => ({ code: `DEP-${i + 1}`, name: n })));
    if (cleanPath === '/notifications') return json(200, notifications);
    if (cleanPath === '/notifications/read-all' && method === 'POST') {
      notifications.forEach((n) => { n.isRead = true; });
      return json(200, { ok: true });
    }
    if (cleanPath === '/settings') {
      if (method === 'PUT') {
        Object.assign(settings.hospital, body.hospital || {});
        Object.assign(settings.preferences, body.preferences || {});
        Object.assign(settings.security, body.security || {});
      }
      return json(200, settings);
    }

    if (cleanPath.startsWith('/patients')) {
      if (cleanPath === '/patients/prescriptions') return json(200, prescriptions);
      const profMatch = cleanPath.match(/^\/patients\/([^/]+)\/profile$/);
      if (profMatch) {
        const pid = decodeURIComponent(profMatch[1]);
        const pat = patients.find((p) => p.id === pid || p.name === pid);
        if (!pat) return json(404, { message: 'Not found' });
        return json(200, {
          patient: pat,
          appointments: appointments.filter((a) => a.patient === pat.name),
          admissions: admissions.filter((a) => a.patient === pat.name),
          laboratoryReports: labRequests.filter((l) => l.patient === pat.name),
          prescriptions: prescriptions.filter((rx) => rx.patient === pat.name),
          invoices: invoices.filter((i) => i.patient === pat.name),
          payments: payments.filter((p) => p.patient === pat.name),
          medicalHistory: pat.medicalHistory || [],
          vitals: pat.vitals || [],
          documents: pat.documents || [],
        });
      }
      if (cleanPath === '/patients' && method === 'GET') {
        if (currentUser.role === 'Doctor') {
          return json(200, patients.filter((p) => p.doctor === currentUser.name));
        }
        return json(200, patients);
      }
      if (cleanPath === '/patients' && method === 'POST') {
        const created = {
          id: body.id || `P-${String(patients.length + 10).padStart(3, '0')}`,
          initials: body.name.slice(0, 2).toUpperCase(),
          ...body,
          medicalHistory: [],
          vitals: [],
          documents: [],
        };
        patients.unshift(created);
        return json(201, created);
      }
    }

    if (cleanPath === '/doctors') return json(200, doctors);

    if (cleanPath === '/staff') {
      if (currentUser.role !== 'Administrator' && currentUser.role !== 'HR') return json(403, { message: 'Forbidden' });
      if (method === 'GET') return json(200, staff);
      if (method === 'POST') {
        const next = {
          id: body.id || `STF-${String(staff.length + 10).padStart(3, '0')}`,
          initials: body.name.slice(0, 2).toUpperCase(),
          roleKey: resolveStaffRole(body.designation, body.department),
          ...body,
        };
        staff.unshift(next);
        const u = {
          userId: `U-${next.id}`,
          id: `ACC-${next.id}`,
          name: next.name,
          email: next.email,
          role: next.roleKey,
          department: next.department,
          designation: next.designation,
          linkedId: next.id,
          status: next.loginStatus || 'Active',
        };
        users.push(u);
        passwords.set(u.email.toLowerCase(), body.initialPassword || 'Medix@2026');
        return json(201, next);
      }
    }

    if (cleanPath === '/appointments') {
      if (method === 'GET') return json(200, appointments);
      if (method === 'POST') {
        const conflict = appointments.find((a) => a.doctor === body.doctor && a.date === body.date && a.time === body.time && a.status !== 'Cancelled');
        if (conflict) return json(409, { message: `${body.doctor} is already booked at ${body.time}.` });
        const created = {
          id: `APT-${204 + appointments.length}`,
          ...body,
        };
        appointments.unshift(created);
        return json(201, created);
      }
    }

    if (cleanPath === '/admissions') {
      if (method === 'GET') return json(200, admissions);
      if (method === 'POST') {
        const created = { id: `ADM-${106 + admissions.length}`, ...body, ward: 'General' };
        admissions.unshift(created);
        return json(201, created);
      }
    }

    if (cleanPath === '/billing/invoices') {
      if (method === 'GET') return json(200, invoices);
      if (method === 'POST') {
        invoices.unshift(body);
        return json(201, body);
      }
    }
    if (cleanPath === '/billing/payments') return json(200, payments);
    const payMatch = cleanPath.match(/^\/billing\/invoices\/([^/]+)\/payments$/);
    if (payMatch && method === 'POST') {
      const invId = decodeURIComponent(payMatch[1]);
      const inv = invoices.find((i) => i.invoice === invId);
      if (inv) {
        inv.insurance += Number(body.amount);
        inv.balance = Math.max(0, inv.total - inv.insurance);
        inv.status = inv.balance === 0 ? 'Paid' : 'Partial';
        payments.unshift({ id: `PAY-${payments.length + 1}`, invoice: invId, patient: inv.patient, amount: body.amount, paymentMethod: body.paymentMethod });
      }
      return json(200, { ok: true });
    }

    if (cleanPath === '/pharmacy/medicines') return json(200, pharmacy);

    if (cleanPath === '/laboratory/requests' && method === 'GET') return json(200, labRequests);
    const labUpdateMatch = cleanPath.match(/^\/laboratory\/requests\/([^/]+)$/);
    if (labUpdateMatch && method === 'PUT') {
      const id = decodeURIComponent(labUpdateMatch[1]);
      const idx = labRequests.findIndex((l) => l.id === id);
      if (idx >= 0) {
        labRequests[idx] = { ...labRequests[idx], ...body };
        return json(200, labRequests[idx]);
      }
    }

    return json(200, []);
  };
}
