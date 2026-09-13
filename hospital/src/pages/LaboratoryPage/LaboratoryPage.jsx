import MetricBox from '../../components/MetricBox/MetricBox';
import { labRows } from '../../data/mockData';
import './LaboratoryPage.css';

function LaboratoryPage() {
  return (
    <>
      <header className="topbar">
        <div>
          <h1>Laboratory</h1>
          <p>Diagnostic tests and results</p>
        </div>
        <div className="topbar-right">
          <div className="searchbox">⌕ Search...</div>
          <div className="bell">🔔</div>
        </div>
      </header>

      <div className="stats-grid cards-four">
        <MetricBox label="TESTS TODAY" value="47" />
        <MetricBox label="COMPLETED" value="31" />
        <MetricBox label="PROCESSING" value="9" />
        <MetricBox label="PENDING" value="7" />
      </div>

      <div className="table-card lab-panel">
        <div className="panel-header with-action">
          <h3>Lab Requests</h3>
          <button className="primary-btn small-btn">+ New Request</button>
        </div>
        <table>
          <thead>
            <tr>
              <th>Lab ID</th>
              <th>Patient</th>
              <th>Test</th>
              <th>Ordered By</th>
              <th>Date</th>
              <th>Status</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {labRows.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.patient}</td>
                <td>{row.test}</td>
                <td>{row.orderedBy}</td>
                <td>{row.date}</td>
                <td><span className={`pill ${row.status === 'Completed' ? 'active' : row.status === 'Processing' ? 'soft' : row.status === 'Pending' ? 'critical' : 'info'}`}>{row.status}</span></td>
                <td>{row.result}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default LaboratoryPage;
