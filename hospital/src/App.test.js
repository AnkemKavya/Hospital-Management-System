import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import { formatINR } from './utils/currency';

beforeEach(() => {
  localStorage.clear();
});

function signInAs(roleValue = 'Administrator') {
  render(<App />);
  if (roleValue !== 'Administrator') {
    fireEvent.change(screen.getByLabelText('APPLICATION ROLE'), {
      target: { value: roleValue },
    });
  }
  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
}

test('formats currency in Indian Rupees using lakhs/crores grouping', () => {
  expect(formatINR(125000)).toBe('₹1,25,000');
  expect(formatINR(148920)).toBe('₹1,48,920');
  expect(formatINR(0.45, { forceDecimals: true })).toBe('₹0.45');
});

test('logs out back to the login page', () => {
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
  expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
  expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
});

test('dashboard cards navigate to corresponding pages and display INR revenue', () => {
  signInAs('Administrator');

  expect(screen.getByText('₹1,48,920')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /TOTAL PATIENTS/i }));
  expect(screen.getByRole('heading', { name: 'Patients' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Dashboard' }));
  fireEvent.click(screen.getByRole('button', { name: /MONTHLY REVENUE/i }));
  expect(screen.getByRole('heading', { name: 'Billing' })).toBeInTheDocument();
});

test('add patient saves record, updates dashboard, and persists across reload', () => {
  const { unmount } = render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

  fireEvent.click(screen.getByRole('button', { name: 'Patients' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Add Patient' }));

  fireEvent.change(screen.getByLabelText(/Patient Name/i), { target: { value: 'Aarav Sharma' } });
  fireEvent.change(screen.getByLabelText(/Age/i), { target: { value: '36' } });
  fireEvent.change(screen.getByLabelText(/Medical Condition/i), { target: { value: 'Migraine' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Patient' }));

  expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Dashboard' }));
  expect(screen.getByRole('button', { name: /TOTAL PATIENTS/i })).toHaveTextContent('1,285');

  unmount();
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Patients' }));
  expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();
});

test('doctor profile and schedule buttons open interactive modals', () => {
  signInAs('Administrator');
  fireEvent.click(screen.getByRole('button', { name: 'Doctors' }));

  const profileButtons = screen.getAllByRole('button', { name: 'Profile' });
  fireEvent.click(profileButtons[0]);
  expect(screen.getByRole('dialog')).toHaveTextContent('Cardiology');
  fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));

  const scheduleButtons = screen.getAllByRole('button', { name: 'Schedule' });
  fireEvent.click(scheduleButtons[0]);
  expect(screen.getByRole('dialog')).toHaveTextContent('Assigned Appointments');
});

test('appointments booking creates appointment and billing calculates INR invoice', () => {
  signInAs('Administrator');

  fireEvent.click(screen.getByRole('button', { name: 'Appointments' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Book' }));
  fireEvent.change(screen.getByLabelText(/Reason for Visit/i), { target: { value: 'Routine ECG check' } });
  fireEvent.click(screen.getByRole('button', { name: 'Book Appointment' }));
  expect(screen.getByText('APT-207')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Billing' }));
  fireEvent.click(screen.getByRole('button', { name: '+ New Invoice' }));
  fireEvent.change(screen.getByLabelText(/Consultation Charges/i), { target: { value: '1000' } });
  fireEvent.change(screen.getByLabelText(/Room Charges/i), { target: { value: '2000' } });
  fireEvent.change(screen.getByLabelText(/Medicine Charges/i), { target: { value: '0' } });
  fireEvent.change(screen.getByLabelText(/Laboratory Charges/i), { target: { value: '0' } });
  fireEvent.change(screen.getByLabelText(/Other Service Charges/i), { target: { value: '0' } });
  fireEvent.change(screen.getByLabelText(/Tax/i), { target: { value: '10' } });
  fireEvent.change(screen.getByLabelText(/Discount/i), { target: { value: '300' } });
  fireEvent.change(screen.getByLabelText(/Paid \/ Insurance/i), { target: { value: '1000' } });

  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText('₹3,000')).toBeInTheDocument();
  expect(within(dialog).getByText('₹2,000')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Save Invoice' }));
  expect(screen.getByText('INV-1046')).toBeInTheDocument();
});

test('admissions, pharmacy, laboratory, reports, and settings workflows work end-to-end', () => {
  signInAs('Administrator');

  fireEvent.click(screen.getByRole('button', { name: 'Admissions' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Admit Patient' }));
  fireEvent.change(screen.getByLabelText(/Diagnosis/i), { target: { value: 'Observation' } });
  fireEvent.click(screen.getByRole('button', { name: 'Confirm Admission' }));
  expect(screen.getByText('Observation · ADM-107')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Pharmacy' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Add Drug' }));
  fireEvent.change(screen.getByLabelText(/Drug Name/i), { target: { value: 'Azithromycin 500mg' } });
  fireEvent.change(screen.getByLabelText(/Unit Price/i), { target: { value: '45' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Drug' }));
  expect(screen.getByText('Azithromycin 500mg')).toBeInTheDocument();
  expect(screen.getByText('₹45.00')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Laboratory' }));
  fireEvent.click(screen.getByRole('button', { name: '+ New Request' }));
  fireEvent.change(screen.getByLabelText(/Test Name/i), { target: { value: 'Thyroid Profile' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }));
  expect(screen.getByText('Thyroid Profile')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Reports' }));
  expect(screen.getByText('Billing & Revenue Report (INR ₹)')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
  fireEvent.change(screen.getByLabelText(/Hospital Name/i), { target: { value: 'MediReach Care' } });
  const saveButtons = screen.getAllByRole('button', { name: /Save Changes/i });
  fireEvent.click(saveButtons[0]);
  expect(screen.getByText('MediReach Care')).toBeInTheDocument();
});

test('global search and notification bell work and employee role enforces restrictions', () => {
  signInAs('Employee');

  expect(screen.queryByRole('button', { name: 'Billing' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Reports' })).not.toBeInTheDocument();

  const searchInput = screen.getByLabelText('Global search');
  fireEvent.change(searchInput, { target: { value: 'Metformin' } });
  expect(screen.getByRole('listbox', { name: 'Search results' })).toHaveTextContent('Metformin 500mg');
  fireEvent.click(screen.getByRole('button', { name: /Metformin 500mg/i }));
  expect(screen.getByRole('heading', { name: 'Pharmacy' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
  expect(screen.getByRole('region', { name: 'Notifications panel' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Mark all read/i }));
  expect(screen.getByText('Notifications (0 unread)')).toBeInTheDocument();
});
