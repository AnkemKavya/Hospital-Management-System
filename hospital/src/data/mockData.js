export const navItems = [
  'Dashboard',
  'Patients',
  'Doctors',
  'Appointments',
  'Admissions',
  'Billing',
  'Pharmacy',
  'Laboratory',
  'Reports',
  'Settings',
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
  { initials: 'CW', name: 'Dr. Chen Wei', specialty: 'Cardiology', status: 'Available', patients: '14', experience: '12 yrs', rating: '4.9', days: 'Mon-Fri', accent: 'purple' },
  { initials: 'PN', name: 'Dr. Priya Nair', specialty: 'Internal Medicine', status: 'In Surgery', patients: '22', experience: '8 yrs', rating: '4.7', days: 'Mon-Sat', accent: 'purple' },
  { initials: 'JO', name: 'Dr. James Osei', specialty: 'Neurology', status: 'Available', patients: '11', experience: '15 yrs', rating: '4.8', days: 'Tue-Sat', accent: 'purple' },
  { initials: 'FA', name: 'Dr. Fatima Al-Rashid', specialty: 'Orthopedics', status: 'On Leave', patients: '9', experience: '10 yrs', rating: '4.6', days: 'Mon-Fri', accent: 'purple' },
  { initials: 'YT', name: 'Dr. Yuki Tanaka', specialty: 'Pediatrics', status: 'Available', patients: '31', experience: '6 yrs', rating: '4.9', days: 'Mon-Fri', accent: 'purple' },
  { initials: 'AM', name: 'Dr. Andre Moreau', specialty: 'Oncology', status: 'Available', patients: '7', experience: '20 yrs', rating: '4.8', days: 'Wed-Sun', accent: 'purple' },
];

export const appointments = [
  { id: 'APT-201', patient: 'Margaret Sullivan', doctor: 'Dr. Chen Wei', date: 'Sep 12, 2026', time: '09:30 AM', type: 'Follow-up', status: 'Confirmed' },
  { id: 'APT-202', patient: 'Robert Kauffman', doctor: 'Dr. Priya Nair', date: 'Sep 12, 2026', time: '11:00 AM', type: 'Consultation', status: 'Confirmed' },
  { id: 'APT-203', patient: 'Aisha Thompson', doctor: 'Dr. James Osei', date: 'Sep 12, 2026', time: '02:00 PM', type: 'Emergency', status: 'In Progress' },
  { id: 'APT-204', patient: 'Emily Nakamura', doctor: 'Dr. Fatima Al-Rashid', date: 'Sep 13, 2026', time: '10:00 AM', type: 'Check-up', status: 'Scheduled' },
  { id: 'APT-205', patient: 'David Hernandez', doctor: 'Dr. Chen Wei', date: 'Sep 13, 2026', time: '03:30 PM', type: 'Follow-up', status: 'Scheduled' },
  { id: 'APT-206', patient: 'Sarah Lindqvist', doctor: 'Dr. James Osei', date: 'Sep 14, 2026', time: '09:00 AM', type: 'Consultation', status: 'Scheduled' },
];

export const admissions = [
  { patient: 'Margaret Sullivan', condition: 'Hypertension', ward: 'General', bed: 'B-10', doctor: 'Dr. Chen Wei', admitted: 'Sep 3, 2026', days: '10', status: 'Active' },
  { patient: 'Robert Kauffman', condition: 'Diabetes Type II', ward: 'ICU', bed: 'B-13', doctor: 'Dr. Priya Nair', admitted: 'Sep 5, 2026', days: '3', status: 'Active' },
  { patient: 'Aisha Thompson', condition: 'Appendicitis', ward: 'General', bed: 'B-16', doctor: 'Dr. James Osei', admitted: 'Sep 8, 2026', days: '5', status: 'Critical' },
  { patient: 'David Hernandez', condition: 'Cardiac Arrhythmia', ward: 'Cardiology', bed: 'B-19', doctor: 'Dr. Chen Wei', admitted: 'Sep 1, 2026', days: '10', status: 'Active' },
  { patient: 'Charles Okonkwo', condition: 'Pneumonia', ward: 'General', bed: 'B-22', doctor: 'Dr. Priya Nair', admitted: 'Sep 9, 2026', days: '4', status: 'Critical' },
  { patient: 'Sarah Lindqvist', condition: 'Migraine Chronic', ward: 'ICU', bed: 'B-25', doctor: 'Dr. James Osei', admitted: 'Sep 6, 2026', days: '4', status: 'Active' },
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
  { id: 'LAB-501', patient: 'Robert Kauffman', test: 'HbA1c Panel', orderedBy: 'Dr. Priya Nair', date: 'Sep 9, 2026', status: 'Completed', result: '7.8%' },
  { id: 'LAB-502', patient: 'Charles Okonkwo', test: 'Complete Blood Count', orderedBy: 'Dr. Priya Nair', date: 'Sep 9, 2026', status: 'Completed', result: 'Abnormal' },
  { id: 'LAB-503', patient: 'Aisha Thompson', test: 'Abdominal Ultrasound', orderedBy: 'Dr. James Osei', date: 'Sep 8, 2026', status: 'Processing', result: '-' },
  { id: 'LAB-504', patient: 'David Hernandez', test: 'ECG + Holter Monitor', orderedBy: 'Dr. Chen Wei', date: 'Sep 7, 2026', status: 'Completed', result: 'AF detected' },
  { id: 'LAB-505', patient: 'Margaret Sullivan', test: 'Lipid Profile', orderedBy: 'Dr. Chen Wei', date: 'Sep 10, 2026', status: 'Pending', result: '-' },
  { id: 'LAB-506', patient: 'Sarah Lindqvist', test: 'MRI Brain', orderedBy: 'Dr. James Osei', date: 'Sep 10, 2026', status: 'Scheduled', result: '-' },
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
