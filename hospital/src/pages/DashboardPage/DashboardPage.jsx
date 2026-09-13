import StatCard from '../../components/StatCard/StatCard';
import { dashboardStats, recentPatients, wardOccupancy, alerts } from '../../data/mockData';
import './Dashboard.css';

function DashboardPage() {
  return (
    <>
      <header className="topbar">
        <div>
          <h1>Dashboard</h1>
          <p>Thursday, Sep 11, 2026</p>
        </div>
        <div className="topbar-right">
          <div className="searchbox">⌕ Search...</div>
          <div className="bell">🔔</div>
        </div>
      </header>

      <section className="stats-grid cards-two">
        {dashboardStats.slice(0, 2).map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      <section className="stats-grid cards-two">
        {dashboardStats.slice(2, 4).map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      <div className="dashboard-lower">
        <section className="panel recent-patients">
          <div className="panel-header">
            <h3>Recent Patients</h3>
            <button className="text-button">View all ›</button>
          </div>
          <div className="patient-list">
            {recentPatients.map((patient) => (
              <div className="patient-row" key={patient.name}>
                <div className="patient-avatar">{patient.initials}</div>
                <div className="patient-meta">
                  <div className="patient-name">{patient.name}</div>
                  <div className="patient-condition">{patient.condition} • {patient.doctor}</div>
                </div>
                <div className="patient-date">{patient.date}</div>
                <span className={`status-badge ${patient.status === 'Critical' ? 'critical' : 'active'}`}>{patient.status}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel occupancy-panel">
          <h3>Ward Occupancy</h3>
          {wardOccupancy.map((ward) => (
            <div key={ward.label} className="occupancy-row">
              <div className="ward-label">{ward.label}</div>
              <div className="progress-track">
                <span style={{ width: `${(ward.current / ward.total) * 100}%`, background: ward.color }} />
              </div>
              <div className="ward-value">{ward.current}/{ward.total}</div>
            </div>
          ))}
        </section>

        <section className="panel alerts-panel">
          <h3>Alerts</h3>
          <div className="alerts-list">
            {alerts.map((alert) => (
              <div key={alert.text} className={`alert-row ${alert.type}`}>
                <span className="alert-icon">⚠</span>
                <span>{alert.text}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

export default DashboardPage;
