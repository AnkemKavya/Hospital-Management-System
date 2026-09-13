import './MetricBox.css';

function MetricBox({ label, value, note, color }) {
  return (
    <div className={`metric-box ${color || ''}`}>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      {note ? <div className="metric-note">{note}</div> : null}
    </div>
  );
}

export default MetricBox;
