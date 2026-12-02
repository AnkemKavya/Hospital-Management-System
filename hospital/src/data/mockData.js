export const navItems = [
  'Dashboard',
  'Patients',
  'Doctors',
  'Appointments',
  'Admissions',
  'Billing',
  'Pharmacy',
  'Laboratory',
  'Staff',
  'Reports',
  'Settings',
];

export const hospitalDepartments = [
  'General Medicine',
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Gynecology',
  'Dermatology',
  'ENT',
  'Ophthalmology',
  'General Surgery',
  'Emergency',
  'Oncology',
];

export const admissionCategories = [
  'General Ward',
  'Women Ward',
  'Men Ward',
  'Pediatric Ward',
  'Special Room',
  'Private Room',
  'ICU',
  'Emergency Ward',
  'Other',
];

export const labStatusWorkflow = [
  'Pending',
  'Sample Collected',
  'Processing',
  'Completed',
];

export const staffCategories = {
  Administration: ['Hospital Administrator', 'Administrative Officer', 'Office Staff'],
  Reception: ['Receptionist', 'Front Desk Executive'],
  Nursing: ['Ward Nurse', 'Nursing Assistant', 'Head Nurse'],
  'Hospital Operations': ['Cleaner', 'Housekeeping Staff', 'Ward Assistant', 'Maintenance Staff'],
  'Human Resources': ['HR Manager', 'HR Executive'],
  Finance: ['Billing Staff', 'Accountant', 'Cashier'],
  'Other Departments': ['Pharmacy Staff', 'Laboratory Staff', 'Security Staff', 'Other Non-Doctor Employee'],
};

export const appointmentTimeSlots = [
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '03:30 PM',
  '04:00 PM',
];

export const dashboardStats = [
  { label: 'TOTAL PATIENTS', value: '1,284', trend: '+18 this week', accent: 'blue' },
  { label: 'ACTIVE DOCTORS', value: '34', trend: '6 on leave', accent: 'purple' },
  { label: "TODAY'S APPOINTMENTS", value: '82', trend: '14 pending', accent: 'orange' },
  { label: 'MONTHLY REVENUE', value: '₹1,48,920', trend: '+12% vs last month', accent: 'green' },
];

export const recentPatients = [
  { initials: 'MS', name: 'Margaret Sullivan', condition: 'Hypertension', doctor: 'Dr. Chen Wei', date: 'Sep 3, 2026', status: 'Active' },
  { initials: 'RK', name: 'Robert Kauffman', condition: 'Diabetes Type II', doctor: 'Dr. Priya Nair', date: 'Sep 5, 2026', status: 'Active' },
  { initials: 'AT', name: 'Aisha Thompson', condition: 'Appendicitis', doctor: 'Dr. James Osei', date: 'Sep 8, 2026', status: 'Critical' },
  { initials: 'DH', name: 'David Hernandez', condition: 'Cardiac Arrhythmia', doctor: 'Dr. Chen Wei', date: 'Sep 1, 2026', status: 'Active' },
];

export const patientRows = [
  { id: 'P-001', initials: 'MS', name: 'Margaret Sullivan', email: 'm.sullivan@email.com', age: '54', gender: 'Female', blood: 'A+', condition: 'Hypertension', doctor: 'Dr. Chen Wei', admitted: 'Sep 3, 2026', status: 'Active' },
  { id: 'P-002', initials: 'RK', name: 'Robert Kauffman', email: 'r.kauffman@email.com', age: '67', gender: 'Male', blood: 'O-', condition: 'Diabetes Type II', doctor: 'Dr. Priya Nair', admitted: 'Sep 5, 2026', status: 'Active' },
  { id: 'P-003', initials: 'AT', name: 'Aisha Thompson', email: 'a.thompson@email.com', age: '31', gender: 'Female', blood: 'B+', condition: 'Appendicitis', doctor: 'Dr. James Osei', admitted: 'Sep 8, 2026', status: 'Critical' },
  { id: 'P-004', initials: 'DH', name: 'David Hernandez', email: 'd.hernandez@email.com', age: '45', gender: 'Male', blood: 'AB+', condition: 'Cardiac Arrhythmia', doctor: 'Dr. Chen Wei', admitted: 'Sep 1, 2026', status: 'Active' },
  { id: 'P-005', initials: 'EN', name: 'Emily Nakamura', email: 'e.nakamura@email.com', age: '28', gender: 'Female', blood: 'O+', condition: 'Fractured Tibia', doctor: 'Dr. Fatima Al-Rashid', admitted: 'Aug 28, 2026', status: 'Discharged' },
];

export const doctors = [
  {
    id: 'DOC-001',
    initials: 'CW',
    name: 'Dr. Chen Wei',
    specialty: 'Cardiology',
    department: 'Cardiology',
    status: 'Available',
    patients: '14',
    experience: '12 yrs',
    days: 'Mon-Sat',
    workingHours: '09:00 AM - 05:00 PM',
    leaveStatus: 'Active',
    leaveNote: '',
    phone: '+91 98801 44200',
    email: 'chen.wei@medixhospital.in',
    room: 'OPD-201',
  },
  {
    id: 'DOC-002',
    initials: 'PN',
    name: 'Dr. Priya Nair',
    specialty: 'Internal Medicine',
    department: 'General Medicine',
    status: 'Available',
    patients: '22',
    experience: '8 yrs',
    days: 'Mon-Sat',
    workingHours: '09:00 AM - 04:30 PM',
    leaveStatus: 'Active',
    leaveNote: '',
    phone: '+91 98801 44319',
    email: 'priya.nair@medixhospital.in',
    room: 'OPD-202',
  },
  {
    id: 'DOC-003',
    initials: 'JO',
    name: 'Dr. James Osei',
    specialty: 'Neurology',
    department: 'Neurology',
    status: 'Available',
    patients: '11',
    experience: '15 yrs',
    days: 'Tue-Sat',
    workingHours: '09:30 AM - 05:30 PM',
    leaveStatus: 'Active',
    leaveNote: '',
    phone: '+91 98801 44438',
    email: 'james.osei@medixhospital.in',
    room: 'OPD-203',
  },
  {
    id: 'DOC-004',
    initials: 'FA',
    name: 'Dr. Fatima Al-Rashid',
    specialty: 'Orthopedics',
    department: 'Orthopedics',
    status: 'On Leave',
    patients: '9',
    experience: '10 yrs',
    days: 'Mon-Fri',
    workingHours: '09:00 AM - 04:00 PM',
    leaveStatus: 'On Leave',
    leaveNote: 'Medical Conference (Sep 11 - Sep 15)',
    phone: '+91 98801 44557',
    email: 'fatima.rashid@medixhospital.in',
    room: 'OPD-204',
  },
  {
    id: 'DOC-005',
    initials: 'YT',
    name: 'Dr. Yuki Tanaka',
    specialty: 'Pediatrics',
    department: 'Pediatrics',
    status: 'Available',
    patients: '31',
    experience: '6 yrs',
    days: 'Mon-Fri',
    workingHours: '09:00 AM - 05:00 PM',
    leaveStatus: 'Active',
    leaveNote: '',
    phone: '+91 98801 44676',
    email: 'yuki.tanaka@medixhospital.in',
    room: 'OPD-205',
  },
  {
    id: 'DOC-006',
    initials: 'AM',
    name: 'Dr. Andre Moreau',
    specialty: 'Oncology',
    department: 'Oncology',
    status: 'Available',
    patients: '7',
    experience: '20 yrs',
    days: 'Wed-Sun',
    workingHours: '10:00 AM - 06:00 PM',
    leaveStatus: 'Active',
    leaveNote: '',
    phone: '+91 98801 44795',
    email: 'andre.moreau@medixhospital.in',
    room: 'OPD-206',
  },
];

export const staffMembers = [
  {
    id: 'STF-001',
    name: 'Ananya Deshmukh',
    department: 'Reception',
    designation: 'Receptionist',
    phone: '+91 98451 11201',
    email: 'ananya.d@medixhospital.in',
    joiningDate: 'Mar 12, 2024',
    employmentStatus: 'Active',
    loginStatus: 'Active',
    roleKey: 'Receptionist',
  },
  {
    id: 'STF-002',
    name: 'Kavitha Menon',
    department: 'Nursing',
    designation: 'Head Nurse',
    assignedWard: 'General Ward',
    phone: '+91 98451 11202',
    email: 'kavitha.m@medixhospital.in',
    joiningDate: 'Jan 08, 2023',
    employmentStatus: 'Active',
    loginStatus: 'Active',
    roleKey: 'Nursing',
  },
  {
    id: 'STF-003',
    name: 'Raghavendra Rao',
    department: 'Other Departments',
    designation: 'Laboratory Staff',
    phone: '+91 98451 11203',
    email: 'raghav.lab@medixhospital.in',
    joiningDate: 'Jul 19, 2024',
    employmentStatus: 'Active',
    loginStatus: 'Active',
    roleKey: 'Laboratory',
  },
  {
    id: 'STF-004',
    name: 'Sneha Kulkarni',
    department: 'Finance',
    designation: 'Billing Staff',
    phone: '+91 98451 11204',
    email: 'sneha.billing@medixhospital.in',
    joiningDate: 'Nov 02, 2023',
    employmentStatus: 'Active',
    loginStatus: 'Active',
    roleKey: 'Billing',
  },
  {
    id: 'STF-005',
    name: 'Vikram Joshi',
    department: 'Human Resources',
    designation: 'HR Manager',
    phone: '+91 98451 11205',
    email: 'vikram.hr@medixhospital.in',
    joiningDate: 'May 14, 2022',
    employmentStatus: 'Active',
    loginStatus: 'Active',
    roleKey: 'HR',
  },
  {
    id: 'STF-006',
    name: 'Deepak Verma',
    department: 'Other Departments',
    designation: 'Pharmacy Staff',
    phone: '+91 98451 11206',
    email: 'deepak.pharma@medixhospital.in',
    joiningDate: 'Feb 20, 2025',
    employmentStatus: 'Active',
    loginStatus: 'Active',
    roleKey: 'Pharmacy',
  },
  {
    id: 'STF-007',
    name: 'Ramesh Gowda',
    department: 'Hospital Operations',
    designation: 'Cleaner',
    phone: '+91 98451 11207',
    email: 'ramesh.ops@medixhospital.in',
    joiningDate: 'Aug 05, 2024',
    employmentStatus: 'Active',
    loginStatus: 'Active',
    roleKey: 'Housekeeping',
  },
  {
    id: 'STF-008',
    name: 'Suresh Nair',
    department: 'Other Departments',
    designation: 'Security Staff',
    phone: '+91 98451 11208',
    email: 'suresh.sec@medixhospital.in',
    joiningDate: 'Oct 11, 2023',
    employmentStatus: 'Active',
    loginStatus: 'Active',
    roleKey: 'Security',
  },
];

export const appointments = [
  { id: 'APT-201', patient: 'Margaret Sullivan', doctor: 'Dr. Chen Wei', department: 'Cardiology', date: 'Sep 12, 2026', time: '09:30 AM', type: 'Follow-up', status: 'Confirmed' },
  { id: 'APT-202', patient: 'Robert Kauffman', doctor: 'Dr. Priya Nair', department: 'General Medicine', date: 'Sep 12, 2026', time: '11:00 AM', type: 'Consultation', status: 'Confirmed' },
  { id: 'APT-203', patient: 'Aisha Thompson', doctor: 'Dr. James Osei', department: 'Neurology', date: 'Sep 12, 2026', time: '02:00 PM', type: 'Emergency', status: 'In Progress' },
  { id: 'APT-204', patient: 'Emily Nakamura', doctor: 'Dr. Yuki Tanaka', department: 'Pediatrics', date: 'Sep 13, 2026', time: '10:00 AM', type: 'Check-up', status: 'Scheduled' },
  { id: 'APT-205', patient: 'David Hernandez', doctor: 'Dr. Chen Wei', department: 'Cardiology', date: 'Sep 13, 2026', time: '03:30 PM', type: 'Follow-up', status: 'Scheduled' },
  { id: 'APT-206', patient: 'Sarah Lindqvist', doctor: 'Dr. James Osei', department: 'Neurology', date: 'Sep 14, 2026', time: '09:00 AM', type: 'Consultation', status: 'Scheduled' },
];

export const admissions = [
  { id: 'ADM-101', patient: 'Margaret Sullivan', condition: 'Hypertension', ward: 'General', admissionCategory: 'Women Ward', department: 'Cardiology', room: 'R-201', bed: 'B-10', doctor: 'Dr. Chen Wei', admitted: 'Sep 3, 2026', days: '10', status: 'Active' },
  { id: 'ADM-102', patient: 'Robert Kauffman', condition: 'Diabetes Type II', ward: 'ICU', admissionCategory: 'ICU', department: 'General Medicine', room: 'R-301', bed: 'B-13', doctor: 'Dr. Priya Nair', admitted: 'Sep 5, 2026', days: '3', status: 'Active' },
  { id: 'ADM-103', patient: 'Aisha Thompson', condition: 'Appendicitis', ward: 'General', admissionCategory: 'Emergency Ward', department: 'General Surgery', room: 'R-104', bed: 'B-16', doctor: 'Dr. James Osei', admitted: 'Sep 8, 2026', days: '5', status: 'Critical' },
  { id: 'ADM-104', patient: 'David Hernandez', condition: 'Cardiac Arrhythmia', ward: 'General', admissionCategory: 'Special Room', department: 'Cardiology', room: 'R-402', bed: 'B-19', doctor: 'Dr. Chen Wei', admitted: 'Sep 1, 2026', days: '10', status: 'Active' },
  { id: 'ADM-105', patient: 'Charles Okonkwo', condition: 'Pneumonia', ward: 'General', admissionCategory: 'Men Ward', department: 'General Medicine', room: 'R-208', bed: 'B-22', doctor: 'Dr. Priya Nair', admitted: 'Sep 9, 2026', days: '4', status: 'Critical' },
  { id: 'ADM-106', patient: 'Sarah Lindqvist', condition: 'Migraine Chronic', ward: 'ICU', admissionCategory: 'ICU', department: 'Neurology', room: 'R-302', bed: 'B-25', doctor: 'Dr. James Osei', admitted: 'Sep 6, 2026', days: '4', status: 'Active' },
];

export const billingRows = [
  { invoice: 'INV-1041', patient: 'Margaret Sullivan', date: 'Sep 10, 2026', service: 'Cardiology Consultation', total: '₹480', insurance: '₹380', balance: '₹100', status: 'Partial' },
  { invoice: 'INV-1042', patient: 'Robert Kauffman', date: 'Sep 7, 2026', service: 'Diabetes Management', total: '₹320', insurance: '₹320', balance: '₹0', status: 'Paid' },
  { invoice: 'INV-1043', patient: 'Aisha Thompson', date: 'Sep 9, 2026', service: 'Emergency Surgery', total: '₹8,400', insurance: '₹6,000', balance: '₹2,400', status: 'Pending' },
  { invoice: 'INV-1044', patient: 'Emily Nakamura', date: 'Aug 30, 2026', service: 'X-Ray + Cast', total: '₹760', insurance: '₹600', balance: '₹160', status: 'Partial' },
  { invoice: 'INV-1045', patient: 'Charles Okonkwo', date: 'Sep 10, 2026', service: 'ICU — 2 Days', total: '₹3,200', insurance: '₹2,800', balance: '₹400', status: 'Pending' },
];

export const pharmacyRows = [
  { id: 'MED-01', name: 'Metformin 500mg', category: 'Antidiabetic', stock: 842, reorder: 200, expiry: 'Mar 2027', supplier: 'PharmaCorp', price: '₹0.45', status: 'Active' },
  { id: 'MED-02', name: 'Amlodipine 5mg', category: 'Antihypertensive', stock: 56, reorder: 100, expiry: 'Nov 2026', supplier: 'MediSupply', price: '₹0.80', status: 'Low Stock' },
  { id: 'MED-03', name: 'Amoxicillin 250mg', category: 'Antibiotic', stock: 620, reorder: 150, expiry: 'Jun 2027', supplier: 'PharmaCorp', price: '₹0.35', status: 'Active' },
  { id: 'MED-04', name: 'Ibuprofen 400mg', category: 'NSAID', stock: 1200, reorder: 300, expiry: 'Jan 2028', supplier: 'GenericMed', price: '₹0.20', status: 'Active' },
  { id: 'MED-05', name: 'Atorvastatin 20mg', category: 'Statin', stock: 38, reorder: 100, expiry: 'Sep 2026', supplier: 'MediSupply', price: '₹1.20', status: 'Low Stock' },
  { id: 'MED-06', name: 'Omeprazole 20mg', category: 'PPI', stock: 540, reorder: 200, expiry: 'Apr 2027', supplier: 'GenericMed', price: '₹0.55', status: 'Active' },
];

export const labRows = [
  { id: 'LAB-501', patient: 'Robert Kauffman', test: 'HbA1c Panel', orderedBy: 'Dr. Priya Nair', date: 'Sep 9, 2026', status: 'Completed', result: '7.8%', reportFile: 'hba1c-robert-kauffman.pdf' },
  { id: 'LAB-502', patient: 'Charles Okonkwo', test: 'Complete Blood Count', orderedBy: 'Dr. Priya Nair', date: 'Sep 9, 2026', status: 'Completed', result: 'Abnormal', reportFile: 'cbc-charles-okonkwo.pdf' },
  { id: 'LAB-503', patient: 'Aisha Thompson', test: 'Abdominal Ultrasound', orderedBy: 'Dr. James Osei', date: 'Sep 8, 2026', status: 'Processing', result: '-' },
  { id: 'LAB-504', patient: 'David Hernandez', test: 'ECG + Holter Monitor', orderedBy: 'Dr. Chen Wei', date: 'Sep 7, 2026', status: 'Completed', result: 'AF detected', reportFile: 'ecg-david-hernandez.pdf' },
  { id: 'LAB-505', patient: 'Margaret Sullivan', test: 'Lipid Profile', orderedBy: 'Dr. Chen Wei', date: 'Sep 10, 2026', status: 'Pending', result: '-' },
  { id: 'LAB-506', patient: 'Sarah Lindqvist', test: 'MRI Brain', orderedBy: 'Dr. James Osei', date: 'Sep 10, 2026', status: 'Sample Collected', result: '-' },
];

export const initialPrescriptions = [
  { id: 'RX-101', patient: 'Margaret Sullivan', doctor: 'Dr. Chen Wei', medicine: 'Amlodipine 5mg', dosage: '1 tab once daily', duration: '30 days', date: 'Sep 3, 2026' },
  { id: 'RX-102', patient: 'Robert Kauffman', doctor: 'Dr. Priya Nair', medicine: 'Metformin 500mg', dosage: '1 tab twice daily', duration: '30 days', date: 'Sep 5, 2026' },
  { id: 'RX-103', patient: 'David Hernandez', doctor: 'Dr. Chen Wei', medicine: 'Atorvastatin 20mg', dosage: '1 tab at bedtime', duration: '15 days', date: 'Sep 1, 2026' },
];

export const initialMedicalHistory = [
  { id: 'MH-101', patient: 'Margaret Sullivan', date: 'Sep 3, 2026', doctor: 'Dr. Chen Wei', diagnosis: 'Stage 1 Hypertension', notes: 'BP 146/92 mmHg. Advised low-sodium diet and Amlodipine.' },
  { id: 'MH-102', patient: 'Robert Kauffman', date: 'Sep 5, 2026', doctor: 'Dr. Priya Nair', diagnosis: 'Type II Diabetes Mellitus', notes: 'HbA1c 7.8%. Continue Metformin 500mg BD.' },
  { id: 'MH-103', patient: 'Aisha Thompson', date: 'Sep 8, 2026', doctor: 'Dr. James Osei', diagnosis: 'Acute Appendicitis', notes: 'Abdominal tenderness RLQ. Ultrasound in progress.' },
];

export const initialVitals = [
  { id: 'VIT-101', patient: 'Margaret Sullivan', recordedAt: 'Sep 10, 2026 09:00 AM', bp: '138/86', hr: '76 bpm', temp: '98.4 °F', spo2: '99%' },
  { id: 'VIT-102', patient: 'Aisha Thompson', recordedAt: 'Sep 10, 2026 10:15 AM', bp: '112/74', hr: '98 bpm', temp: '100.8 °F', spo2: '97%' },
];

export const initialPatientDocuments = [
  { id: 'DOCU-101', patient: 'Margaret Sullivan', name: 'ecg-baseline-report.pdf', category: 'Cardiology', uploadedAt: 'Sep 3, 2026', size: '240 KB' },
  { id: 'DOCU-102', patient: 'Emily Nakamura', name: 'discharge-summary-tibia.pdf', category: 'Discharge Summary', uploadedAt: 'Sep 1, 2026', size: '185 KB' },
];

export const wardOccupancy = [
  { label: 'General', current: 68, total: 80, color: '#18b7ff' },
  { label: 'ICU', current: 12, total: 16, color: '#18b7ff' },
  { label: 'Pediatrics', current: 24, total: 30, color: '#18b7ff' },
  { label: 'Surgery', current: 8, total: 12, color: '#18b7ff' },
];

export const alerts = [
  { type: 'warning', text: 'Amlodipine 5mg — low stock (56 units)' },
  { type: 'danger', text: 'Charles Okonkwo — critical vitals' },
  { type: 'info', text: '3 lab reports awaiting review' },
];
