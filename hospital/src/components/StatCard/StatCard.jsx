import './StatCard.css';

function StatCard({ label, value, trend, accent, icon }) {
  return (
    <div className={`stat-card accent-${accent}`}>
      <div className="stat-card-head">
        {icon ? <span className="stat-icon">{icon}</span> : null}
        <div className="stat-label">{label}</div>
      </div>
      <div className="stat-card-body">
        <div className="stat-value">{value}</div>
        <div className="stat-trend">{trend}</div>
      </div>
    </div>
  );
}

export default StatCard;
