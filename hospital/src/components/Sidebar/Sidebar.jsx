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
import './Sidebar.css';

function Sidebar({ activeNav, setActiveNav, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="brand-row">
        <div className="brand-badge"><FiHeart /></div>
        <div>
          <div className="brand-name">Medix HMS</div>
          <div className="brand-version">v2.4.1</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <button
            key={item}
            className={`nav-item ${activeNav === item ? 'active' : ''}`}
            onClick={() => setActiveNav(item)}
          >
            <span className="nav-icon">{iconFor(item)}</span>
            <span>{item}</span>
            {activeNav === item && <span className="nav-dot" />}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar">JD</div>
          <div className="user-meta">
            <div className="user-name">James Dawson</div>
            <div className="user-role">Administrator</div>
          </div>
        </div>

        <button className="logout-btn" onClick={onLogout}>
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
