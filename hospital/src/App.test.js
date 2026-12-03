import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';
import { formatINR } from './utils/currency';
import { createMockApiFetch } from './testUtils/mockApiServer';

jest.setTimeout(25000);

beforeEach(() => {
  localStorage.clear();
  window.fetch = createMockApiFetch();
});

const ACCOUNT_SEARCH_LABELS = {
  'ACC-ADMIN': /James Dawson/i,
  'ACC-DOC-001': /Dr\. Chen Wei/i,
  'ACC-STF-004': /Sneha Kulkarni/i,
};

async function selectLoginAccount(accountId) {
  const trigger = screen.getByRole('combobox', { name: /USER ACCOUNT/i });
  fireEvent.click(trigger);
  const listbox = await screen.findByRole('listbox', { name: /USER ACCOUNT/i });
  const matcher = ACCOUNT_SEARCH_LABELS[accountId] || new RegExp(accountId, 'i');
  await waitFor(() => {
    expect(within(listbox).getByRole('option', { name: matcher })).toBeInTheDocument();
  });
  fireEvent.click(within(listbox).getByRole('option', { name: matcher }));
}

async function signInAsAccount(accountId = 'ACC-ADMIN') {
  render(<App />);
  if (accountId !== 'ACC-ADMIN') {
    await selectLoginAccount(accountId);
  }
  fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));
  await screen.findByRole('button', { name: 'Logout' });
}

test('formats currency in Indian Rupees using lakhs/crores grouping', () => {
  expect(formatINR(125000)).toBe('₹1,25,000');
  expect(formatINR(148920)).toBe('₹1,48,920');
  expect(formatINR(0.45, { forceDecimals: true })).toBe('₹0.45');
});

test('renders dynamic hospital title, custom grouped account dropdown with keyboard support, and logs out cleanly', async () => {
  render(<App />);
  expect(document.title).toBe('Medix HMS — Hospital Management System');

  const trigger = screen.getByRole('combobox', { name: /USER ACCOUNT/i });
  fireEvent.click(trigger);
  const listbox = await screen.findByRole('listbox', { name: /USER ACCOUNT/i });
  await within(listbox).findByRole('group', { name: 'Administrator' });
  expect(within(listbox).getByRole('group', { name: 'Doctors' })).toBeInTheDocument();
  expect(within(listbox).getByRole('group', { name: 'Hospital Staff' })).toBeInTheDocument();

  fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  fireEvent.keyDown(trigger, { key: 'Enter' });
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  expect(screen.getByLabelText('EMAIL ADDRESS')).toHaveValue('manager@medixhospital.com');

  fireEvent.click(trigger);
  await screen.findByRole('listbox');
  fireEvent.keyDown(trigger, { key: 'Escape' });
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

  await selectLoginAccount('ACC-ADMIN');
  fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));
  expect(await screen.findByRole('button', { name: 'Logout' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
  expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
});

test('dashboard cards navigate and settings hospital name updates document title', async () => {
  await signInAsAccount('ACC-ADMIN');

  await screen.findByText('₹480');
  fireEvent.click(screen.getByRole('button', { name: /TOTAL PATIENTS/i }));
  expect(await screen.findByRole('heading', { name: 'Patients' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Dashboard' }));
  fireEvent.click(screen.getByRole('button', { name: /MONTHLY REVENUE/i }));
  expect(await screen.findByRole('heading', { name: 'Billing' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
  fireEvent.change(screen.getByLabelText(/Hospital Name/i), { target: { value: 'Greenview Hospital' } });
  const saveButtons = screen.getAllByRole('button', { name: /Save Changes/i });
  fireEvent.click(saveButtons[0]);
  await waitFor(() => {
    expect(document.title).toBe('Greenview Hospital — Hospital Management System');
  });
});

test('patients page schedules doctor without double booking and shows tabbed complete profile', async () => {
  await signInAsAccount('ACC-ADMIN');

  fireEvent.click(screen.getByRole('button', { name: 'Patients' }));
  await screen.findByText('Margaret Sullivan');
  fireEvent.click(screen.getByRole('button', { name: 'Schedule Doctor for Margaret Sullivan' }));

  const scheduleDialog = screen.getByRole('dialog');
  fireEvent.change(within(scheduleDialog).getByLabelText(/Specialization \/ Department/i), {
    target: { value: 'Neurology' },
  });
  expect(within(scheduleDialog).getByLabelText(/Select Doctor/i)).toHaveValue('Dr. James Osei');

  fireEvent.click(within(scheduleDialog).getByRole('button', { name: '02:30 PM' }));
  fireEvent.click(within(scheduleDialog).getByRole('button', { name: 'Confirm & Save Appointment' }));

  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  fireEvent.click(screen.getByRole('button', { name: 'Appointments' }));
  expect(await screen.findByText('02:30 PM')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Patients' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Schedule Doctor for Robert Kauffman' }));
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

  fireEvent.click(screen.getByRole('button', { name: 'View Margaret Sullivan' }));
  const profileDialog = screen.getByRole('dialog');
  fireEvent.click(within(profileDialog).getByRole('tab', { name: 'Medical History & Vitals' }));
  expect(await within(profileDialog).findByText('Stage 1 Hypertension')).toBeInTheDocument();

  fireEvent.click(within(profileDialog).getByRole('tab', { name: 'Billing & Payments' }));
  expect(await within(profileDialog).findByText('INV-1041')).toBeInTheDocument();
  fireEvent.click(within(profileDialog).getByRole('button', { name: 'Close' }));

  fireEvent.click(screen.getByRole('button', { name: '+ Add Patient' }));
  fireEvent.change(screen.getByLabelText(/Patient Name/i), { target: { value: 'Aarav Sharma' } });
  fireEvent.change(screen.getByLabelText(/Age/i), { target: { value: '36' } });
  fireEvent.change(screen.getByLabelText(/Medical Condition/i), { target: { value: 'Migraine' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Patient' }));
  expect(await screen.findByText('Aarav Sharma')).toBeInTheDocument();
});

test('doctors page renders table without ratings or direct scheduling buttons', async () => {
  await signInAsAccount('ACC-ADMIN');
  fireEvent.click(screen.getByRole('button', { name: 'Doctors' }));
  await screen.findByText('Dr. Chen Wei');

  const table = screen.getByRole('table');
  expect(within(table).getByText('Working Hours')).toBeInTheDocument();
  expect(within(table).queryByText('Rating')).not.toBeInTheDocument();
  expect(within(table).queryByRole('button', { name: /^Schedule$/i })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'View Dr. Chen Wei' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('09:30 AM · Booked');
});

test('appointments filter doctors by department and admissions support ward categories', async () => {
  await signInAsAccount('ACC-ADMIN');

  fireEvent.click(screen.getByRole('button', { name: 'Appointments' }));
  await screen.findByText('APT-201');
  fireEvent.click(screen.getByRole('button', { name: '+ Book' }));
  const aptDialog = screen.getByRole('dialog');
  fireEvent.change(within(aptDialog).getByLabelText(/Department/i), { target: { value: 'Pediatrics' } });
  expect(within(aptDialog).getByLabelText(/Select Doctor/i)).toHaveValue('Dr. Yuki Tanaka');
  fireEvent.change(within(aptDialog).getByLabelText(/Appointment Date/i), { target: { value: '2026-09-11' } });
  fireEvent.click(within(aptDialog).getByRole('button', { name: '03:00 PM' }));
  fireEvent.change(within(aptDialog).getByLabelText(/Reason for Visit/i), { target: { value: 'Pediatric wellness' } });
  fireEvent.click(within(aptDialog).getByRole('button', { name: 'Book Appointment' }));
  expect(await screen.findByText('APT-206')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Admissions' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Admit Patient' }));
  const admDialog = screen.getByRole('dialog');
  fireEvent.change(within(admDialog).getByLabelText(/Admission Category/i), { target: { value: 'Women Ward' } });
  fireEvent.change(within(admDialog).getByLabelText(/Diagnosis/i), { target: { value: 'Post-op Observation' } });
  fireEvent.click(within(admDialog).getByRole('button', { name: 'Confirm Admission' }));

  fireEvent.click(await screen.findByRole('button', { name: 'Women Ward' }));
  expect(await screen.findByText(/Post-op Observation/i)).toBeInTheDocument();
});

test('laboratory 4-status workflow updates report and displays in patient profile', async () => {
  await signInAsAccount('ACC-ADMIN');

  fireEvent.click(screen.getByRole('button', { name: 'Laboratory' }));
  await screen.findByText('LAB-505');
  fireEvent.click(screen.getByRole('button', { name: 'Edit LAB-505' }));
  const labDialog = screen.getByRole('dialog');
  fireEvent.change(within(labDialog).getByLabelText(/Test Status/i), { target: { value: 'Completed' } });
  fireEvent.change(within(labDialog).getByLabelText(/Test Result/i), { target: { value: 'LDL 110 mg/dL' } });
  fireEvent.change(within(labDialog).getByLabelText(/Report File Name/i), {
    target: { value: 'sullivan-lipid-report.pdf' },
  });
  fireEvent.click(within(labDialog).getByRole('button', { name: 'Save Lab Update' }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  fireEvent.click(screen.getByRole('button', { name: 'Patients' }));
  fireEvent.click(await screen.findByRole('button', { name: 'View Margaret Sullivan' }));
  const profileDialog = screen.getByRole('dialog');
  fireEvent.click(within(profileDialog).getByRole('tab', { name: 'Laboratory Reports' }));
  expect(await within(profileDialog).findByText(/LDL 110 mg\/dL/i)).toBeInTheDocument();
  expect(within(profileDialog).getByText(/sullivan-lipid-report\.pdf/i)).toBeInTheDocument();
});

test('staff management handles non-doctor employees only and blocks deactivated logins', async () => {
  await signInAsAccount('ACC-ADMIN');

  fireEvent.click(screen.getByRole('button', { name: 'Staff' }));
  expect(await screen.findByText('Ananya Deshmukh')).toBeInTheDocument();
  expect(screen.queryByText('Dr. Chen Wei')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: '+ Add Staff' }));
  const addDialog = screen.getByRole('dialog');
  fireEvent.change(within(addDialog).getByLabelText(/Staff Name/i), { target: { value: 'Meera Iyer' } });
  fireEvent.change(within(addDialog).getByLabelText(/Contact Number/i), { target: { value: '+91 98451 55001' } });
  fireEvent.change(within(addDialog).getByLabelText(/^Email/i), { target: { value: 'meera.rec@medixhospital.in' } });
  fireEvent.click(within(addDialog).getByRole('button', { name: 'Save Staff' }));
  expect(await screen.findByText('Meera Iyer')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'View Meera Iyer' }));
  const viewDialog = screen.getByRole('dialog');
  fireEvent.click(within(viewDialog).getByRole('button', { name: /Deactivate Login/i }));
  fireEvent.click(within(viewDialog).getByRole('button', { name: 'Close' }));

  fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
  await screen.findByLabelText('EMAIL ADDRESS');
  fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), { target: { value: 'meera.rec@medixhospital.in' } });
  fireEvent.change(screen.getByLabelText('PASSWORD'), { target: { value: 'Medix@2026' } });
  fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));
  expect(await screen.findByText(/currently deactivated/i)).toBeInTheDocument();
});

test('individual accounts enforce RBAC across doctor and billing roles', async () => {
  await signInAsAccount('ACC-DOC-001');
  expect(screen.getByRole('button', { name: 'Patients' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Billing' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Patients' }));
  expect(await screen.findByText('Margaret Sullivan')).toBeInTheDocument();
  expect(screen.queryByText('Robert Kauffman')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
  await screen.findByRole('heading', { name: 'Welcome back' });
  await selectLoginAccount('ACC-STF-004');
  fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));
  await screen.findByRole('button', { name: 'Logout' });
  expect(screen.queryByRole('button', { name: 'Patients' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Billing' })).toBeInTheDocument();
}, 15000);

test('forgot password reset updates credentials and signs in via API', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
  fireEvent.change(screen.getByLabelText(/REGISTERED EMAIL/i), { target: { value: 'ananya.d@medixhospital.in' } });
  fireEvent.change(screen.getByLabelText(/NEW PASSWORD/i), { target: { value: 'Ananya@999' } });
  fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
  const signInBtn = await screen.findByRole('button', { name: /^Sign In$/i });
  fireEvent.click(signInBtn);
  expect(await screen.findByRole('button', { name: 'Logout' }, { timeout: 5000 })).toBeInTheDocument();
});
