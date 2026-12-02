import {
  FiHome,
  FiUsers,
  FiUser,
  FiCalendar,
  FiBriefcase,
  FiCreditCard,
  FiBox,
  FiClipboard,
  FiFileText,
  FiSettings,
  FiLogOut,
  FiHeart,
} from 'react-icons/fi';
import { navItems } from '../../data/mockData';
import { useHospital } from '../../context/HospitalContext';
import { getInitials } from '../../utils/formatters';
import './Sidebar.css';

function Sidebar() {
  const { activeNav, navigateTo, logout, permissions, settings, role } = useHospital();

  const visibleItems = navItems.filter((item) => permissions.pages.includes(item));
  const userName = settings.profile.name || 'James Dawson';
  const userInitials = getInitials(userName);

  return (
    <aside className="sidebar">
      <div className="brand-row">
        <div className="brand-badge"><FiHeart /></div>
        <div>
          <div className="brand-name">{settings.hospital.name || 'Medix HMS'}</div>
          <div className="brand-version">v2.4.1</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {visibleItems.map((item) => (
          <button
            key={item}
            type="button"
            className={`nav-item ${activeNav === item ? 'active' : ''}`}
            onClick={() => navigateTo(item)}
          >
            <span className="nav-icon">{iconFor(item)}</span>
            <span>{item}</span>
            {activeNav === item && <span className="nav-dot" />}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar">{userInitials}</div>
          <div className="user-meta">
            <div className="user-name">{userName}</div>
            <div className="user-role">{role}</div>
          </div>
        </div>

        <button type="button" className="logout-btn" onClick={logout}>
          <FiLogOut />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

function iconFor(item) {
  const map = {
    Dashboard: <FiHome />,
    Patients: <FiUsers />,
    Doctors: <FiUser />,
    Appointments: <FiCalendar />,
    Admissions: <FiBriefcase />,
    Billing: <FiCreditCard />,
    Pharmacy: <FiBox />,
    Laboratory: <FiClipboard />,
    Reports: <FiFileText />,
    Settings: <FiSettings />,
  };
  return map[item] || <FiHome />;
}

export default Sidebar;
