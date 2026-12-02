import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import { formatINR } from './utils/currency';

beforeEach(() => {
  localStorage.clear();
});

function signInAsAccount(accountId = 'ACC-ADMIN') {
  render(<App />);
  if (accountId !== 'ACC-ADMIN') {
    fireEvent.change(screen.getByLabelText('USER ACCOUNT'), {
      target: { value: accountId },
    });
  }
  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
}

test('formats currency in Indian Rupees using lakhs/crores grouping', () => {
  expect(formatINR(125000)).toBe('₹1,25,000');
  expect(formatINR(148920)).toBe('₹1,48,920');
  expect(formatINR(0.45, { forceDecimals: true })).toBe('₹0.45');
});

test('renders dynamic hospital title, logs in, and logs out back to login page', () => {
  render(<App />);
  expect(document.title).toBe('Medix HMS — Hospital Management System');

  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
  expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
  expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
});

test('dashboard cards navigate and settings hospital name updates document title', () => {
  signInAsAccount('ACC-ADMIN');

  expect(screen.getByText('₹1,48,920')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /TOTAL PATIENTS/i }));
  expect(screen.getByRole('heading', { name: 'Patients' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Dashboard' }));
  fireEvent.click(screen.getByRole('button', { name: /MONTHLY REVENUE/i }));
  expect(screen.getByRole('heading', { name: 'Billing' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
  fireEvent.change(screen.getByLabelText(/Hospital Name/i), { target: { value: 'Greenview Hospital' } });
  const saveButtons = screen.getAllByRole('button', { name: /Save Changes/i });
  fireEvent.click(saveButtons[0]);
  expect(document.title).toBe('Greenview Hospital — Hospital Management System');
});

test('patients page schedules doctor without double booking, opens tabbed profile, and persists', () => {
  const { unmount } = render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

  fireEvent.click(screen.getByRole('button', { name: 'Patients' }));
  fireEvent.click(screen.getByRole('button', { name: 'Schedule Doctor for Margaret Sullivan' }));

  const scheduleDialog = screen.getByRole('dialog');
  fireEvent.change(within(scheduleDialog).getByLabelText(/Specialization \/ Department/i), {
    target: { value: 'Neurology' },
  });
  expect(within(scheduleDialog).getByLabelText(/Select Doctor/i)).toHaveValue('Dr. James Osei');

  fireEvent.click(within(scheduleDialog).getByRole('button', { name: '02:30 PM' }));
  fireEvent.click(within(scheduleDialog).getByRole('button', { name: 'Confirm & Save Appointment' }));

  // Verify synced to Appointments page
  fireEvent.click(screen.getByRole('button', { name: 'Appointments' }));
  expect(screen.getByText('02:30 PM')).toBeInTheDocument();

  // Verify double-booking is prevented and On Leave doctor cannot be booked
  fireEvent.click(screen.getByRole('button', { name: 'Patients' }));
  fireEvent.click(screen.getByRole('button', { name: 'Schedule Doctor for Robert Kauffman' }));
  const secondDialog = screen.getByRole('dialog');
  fireEvent.change(within(secondDialog).getByLabelText(/Specialization \/ Department/i), {
    target: { value: 'Neurology' },
  });
  expect(within(secondDialog).getByRole('button', { name: /02:30 PM \(Booked\)/i })).toBeDisabled();

  fireEvent.change(within(secondDialog).getByLabelText(/Specialization \/ Department/i), {
    target: { value: 'Orthopedics' },
  });
  expect(within(secondDialog).getByText(/Cannot book slots/i)).toBeInTheDocument();
  expect(within(secondDialog).getByRole('button', { name: 'Confirm & Save Appointment' })).toBeDisabled();
  fireEvent.click(within(secondDialog).getByRole('button', { name: 'Cancel' }));

  // Verify complete patient profile tabs
  fireEvent.click(screen.getByRole('button', { name: 'View Margaret Sullivan' }));
  const profileDialog = screen.getByRole('dialog');
  expect(within(profileDialog).getByRole('tab', { name: 'Personal & Doctor' })).toBeInTheDocument();
  expect(within(profileDialog).getByRole('tab', { name: 'Medical History & Vitals' })).toBeInTheDocument();
  expect(within(profileDialog).getByRole('tab', { name: 'Billing & Payments' })).toBeInTheDocument();

  fireEvent.click(within(profileDialog).getByRole('tab', { name: 'Medical History & Vitals' }));
  expect(within(profileDialog).getByText('Stage 1 Hypertension')).toBeInTheDocument();

  fireEvent.click(within(profileDialog).getByRole('tab', { name: 'Billing & Payments' }));
  expect(within(profileDialog).getByText('INV-1041')).toBeInTheDocument();
  fireEvent.click(within(profileDialog).getByRole('button', { name: 'Close' }));

  // Add patient and confirm persistence across reload
  fireEvent.click(screen.getByRole('button', { name: '+ Add Patient' }));
  fireEvent.change(screen.getByLabelText(/Patient Name/i), { target: { value: 'Aarav Sharma' } });
  fireEvent.change(screen.getByLabelText(/Age/i), { target: { value: '36' } });
  fireEvent.change(screen.getByLabelText(/Medical Condition/i), { target: { value: 'Migraine' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Patient' }));
  expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();

  unmount();
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Patients' }));
  expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();
});

test('doctors page renders table without ratings or direct scheduling buttons', () => {
  signInAsAccount('ACC-ADMIN');
  fireEvent.click(screen.getByRole('button', { name: 'Doctors' }));

  const table = screen.getByRole('table');
  expect(within(table).getByText('Working Hours')).toBeInTheDocument();
  expect(within(table).getByText('Appointment Timings')).toBeInTheDocument();
  expect(within(table).getByText('Leave Status')).toBeInTheDocument();
  expect(within(table).queryByText('Rating')).not.toBeInTheDocument();
  expect(within(table).queryByRole('button', { name: /^Schedule$/i })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'View Dr. Chen Wei' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('09:30 AM · Booked');
});

test('appointments filter doctors by department and admissions support ward categories', () => {
  signInAsAccount('ACC-ADMIN');

  fireEvent.click(screen.getByRole('button', { name: 'Appointments' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Book' }));
  const aptDialog = screen.getByRole('dialog');
  fireEvent.change(within(aptDialog).getByLabelText(/Department/i), { target: { value: 'Pediatrics' } });
  expect(within(aptDialog).getByLabelText(/Select Doctor/i)).toHaveValue('Dr. Yuki Tanaka');
  fireEvent.change(within(aptDialog).getByLabelText(/Appointment Date/i), { target: { value: '2026-09-11' } });
  fireEvent.click(within(aptDialog).getByRole('button', { name: '03:00 PM' }));
  fireEvent.change(within(aptDialog).getByLabelText(/Reason for Visit/i), { target: { value: 'Pediatric wellness' } });
  fireEvent.click(within(aptDialog).getByRole('button', { name: 'Book Appointment' }));
  expect(screen.getByText('APT-207')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Admissions' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Admit Patient' }));
  const admDialog = screen.getByRole('dialog');
  fireEvent.change(within(admDialog).getByLabelText(/Admission Category/i), { target: { value: 'Women Ward' } });
  fireEvent.change(within(admDialog).getByLabelText(/Diagnosis/i), { target: { value: 'Post-op Observation' } });
  fireEvent.click(within(admDialog).getByRole('button', { name: 'Confirm Admission' }));

  fireEvent.click(screen.getByRole('button', { name: 'Women Ward' }));
  expect(screen.getByText('Post-op Observation · ADM-107')).toBeInTheDocument();
});

test('laboratory 4-status workflow updates report and displays in patient profile', () => {
  signInAsAccount('ACC-ADMIN');

  fireEvent.click(screen.getByRole('button', { name: 'Laboratory' }));
  expect(screen.getByRole('button', { name: 'Pending' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Sample Collected' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Processing' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Completed' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Edit LAB-505' }));
  const labDialog = screen.getByRole('dialog');
  fireEvent.change(within(labDialog).getByLabelText(/Test Status/i), { target: { value: 'Completed' } });
  fireEvent.change(within(labDialog).getByLabelText(/Test Result/i), { target: { value: 'LDL 110 mg/dL' } });
  fireEvent.change(within(labDialog).getByLabelText(/Report File Name/i), {
    target: { value: 'sullivan-lipid-report.pdf' },
  });
  fireEvent.click(within(labDialog).getByRole('button', { name: 'Save Lab Update' }));

  fireEvent.click(screen.getByRole('button', { name: 'Patients' }));
  fireEvent.click(screen.getByRole('button', { name: 'View Margaret Sullivan' }));
  const profileDialog = screen.getByRole('dialog');
  fireEvent.click(within(profileDialog).getByRole('tab', { name: 'Laboratory Reports' }));
  expect(within(profileDialog).getByText(/LDL 110 mg\/dL/i)).toBeInTheDocument();
  expect(within(profileDialog).getByText(/sullivan-lipid-report\.pdf/i)).toBeInTheDocument();
});

test('staff management handles non-doctor employees only and blocks deactivated logins', () => {
  signInAsAccount('ACC-ADMIN');

  fireEvent.click(screen.getByRole('button', { name: 'Staff' }));
  expect(screen.getByText('Ananya Deshmukh')).toBeInTheDocument();
  expect(screen.getByText('Kavitha Menon')).toBeInTheDocument();
  expect(screen.queryByText('Dr. Chen Wei')).not.toBeInTheDocument();

  fireEvent.change(screen.getByLabelText('Filter staff by department'), { target: { value: 'Nursing' } });
  expect(screen.getByText('Kavitha Menon')).toBeInTheDocument();
  expect(screen.queryByText('Ananya Deshmukh')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Filter staff by department'), { target: { value: 'All' } });

  fireEvent.click(screen.getByRole('button', { name: '+ Add Staff' }));
  const addDialog = screen.getByRole('dialog');
  fireEvent.change(within(addDialog).getByLabelText(/Staff Name/i), { target: { value: 'Meera Iyer' } });
  fireEvent.change(within(addDialog).getByLabelText(/Contact Number/i), { target: { value: '+91 98451 55001' } });
  fireEvent.change(within(addDialog).getByLabelText(/^Email/i), { target: { value: 'meera.rec@medixhospital.in' } });
  fireEvent.click(within(addDialog).getByRole('button', { name: 'Save Staff' }));
  expect(screen.getByText('Meera Iyer')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'View Meera Iyer' }));
  const viewDialog = screen.getByRole('dialog');
  expect(within(viewDialog).queryByText('Medix@2026')).not.toBeInTheDocument();
  fireEvent.click(within(viewDialog).getByRole('button', { name: /Deactivate Login/i }));
  fireEvent.click(within(viewDialog).getByRole('button', { name: 'Close' }));

  fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
  fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), { target: { value: 'meera.rec@medixhospital.in' } });
  fireEvent.change(screen.getByLabelText('PASSWORD'), { target: { value: 'Medix@2026' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
  expect(screen.getByText(/currently deactivated/i)).toBeInTheDocument();
});

test('individual doctor and staff accounts enforce strict RBAC and password reset works', () => {
  // Doctor account sees own patients only
  signInAsAccount('ACC-DOC-001');
  expect(screen.getByRole('button', { name: 'Patients' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Appointments' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Billing' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Staff' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Patients' }));
  expect(screen.getByText('Margaret Sullivan')).toBeInTheDocument();
  expect(screen.queryByText('Robert Kauffman')).not.toBeInTheDocument();

  // Billing Staff sees Billing and Billing-only Reports
  fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
  fireEvent.change(screen.getByLabelText('USER ACCOUNT'), { target: { value: 'ACC-STF-004' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
  expect(screen.queryByRole('button', { name: 'Patients' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Billing' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Reports' }));
  expect(screen.getByText('Billing & Revenue Report (INR ₹)')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Doctors' })).not.toBeInTheDocument();

  // HR sees Staff and Doctors only
  fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
  fireEvent.change(screen.getByLabelText('USER ACCOUNT'), { target: { value: 'ACC-STF-005' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
  expect(screen.getByRole('button', { name: 'Staff' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Doctors' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Billing' })).not.toBeInTheDocument();

  // Cleaner sees Dashboard only
  fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
  fireEvent.change(screen.getByLabelText('USER ACCOUNT'), { target: { value: 'ACC-STF-007' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
  expect(screen.queryByRole('button', { name: 'Patients' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Billing' })).not.toBeInTheDocument();

  // Forgot password resets password cleanly and allows sign in
  fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
  fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
  fireEvent.change(screen.getByLabelText(/REGISTERED EMAIL/i), { target: { value: 'ananya.d@medixhospital.in' } });
  fireEvent.change(screen.getByLabelText(/NEW PASSWORD/i), { target: { value: 'Ananya@999' } });
  fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
  expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument();
});
