import { useEffect, useMemo } from 'react';
import './App.css';
import './components/Navbar.css';
import { HospitalProvider, useHospital } from './context/HospitalContext';
import Sidebar from './components/Sidebar/Sidebar';
import LoginPage from './pages/LoginPage/LoginPage';
import DashboardPage from './pages/DashboardPage/DashboardPage';
import PatientsPage from './pages/PatientsPage/PatientsPage';
import DoctorsPage from './pages/DoctorsPage/DoctorsPage';
import AppointmentsPage from './pages/AppointmentsPage/AppointmentsPage';
import AdmissionsPage from './pages/AdmissionsPage/AdmissionsPage';
import BillingPage from './pages/BillingPage/BillingPage';
import PharmacyPage from './pages/PharmacyPage/PharmacyPage';
import LaboratoryPage from './pages/LaboratoryPage/LaboratoryPage';
import StaffPage from './pages/StaffPage/StaffPage';
import ReportsPage from './pages/Reports/ReportsPage';
import SettingsPage from './pages/Settings/SettingsPage';

function AppShell() {
  const { activeNav, currentUser, permissions, settings, toast } = useHospital();

  useEffect(() => {
    const hospitalName = settings.hospital.name || 'Medix HMS';
    document.title = `${hospitalName} — Hospital Management System`;
  }, [settings.hospital.name]);

  const renderContent = useMemo(() => {
    // Enforce strict route-level RBAC guard
    if (!permissions.pages.includes(activeNav)) {
      return <DashboardPage />;
    }
    switch (activeNav) {
      case 'Patients':
        return <PatientsPage />;
      case 'Doctors':
        return <DoctorsPage />;
      case 'Appointments':
        return <AppointmentsPage />;
      case 'Admissions':
        return <AdmissionsPage />;
      case 'Billing':
        return <BillingPage />;
      case 'Pharmacy':
        return <PharmacyPage />;
      case 'Laboratory':
        return <LaboratoryPage />;
      case 'Staff':
        return <StaffPage />;
      case 'Reports':
        return <ReportsPage />;
      case 'Settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  }, [activeNav, permissions.pages]);

  if (!currentUser.isLoggedIn) {
    return <LoginPage />;
  }

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-panel">{renderContent}</main>
      {toast ? (
        <div className={`hms-toast hms-toast-${toast.type}`} role="status" aria-live="polite">
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}

function App() {
  return (
    <HospitalProvider>
      <AppShell />
    </HospitalProvider>
  );
}

export default App;
