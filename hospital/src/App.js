import { useState, useMemo } from 'react';
import './App.css';
import './components/Navbar.css';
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

function App() {
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const renderContent = useMemo(() => {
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
      default:
        return <DashboardPage />;
    }
  }, [activeNav]);

  if (!isLoggedIn) {
    return <LoginPage onLogin={() => setIsLoggedIn(true)} />;
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeNav={activeNav}
        setActiveNav={setActiveNav}
        onLogout={() => {
          setIsLoggedIn(false);
          setActiveNav('Dashboard');
        }}
      />
      <main className="main-panel">{renderContent}</main>
    </div>
  );
}

export default App;

