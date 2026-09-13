import MetricBox from '../../components/MetricBox/MetricBox';
import { admissions } from '../../data/mockData';
import './AdmissionsPage.css';

function AdmissionsPage() {
  return (
    <>
      <header className="topbar">
        <div>
          <h1>Admissions</h1>
          <p>Inpatient management</p>
        </div>
        <div className="topbar-right">
          <div className="searchbox">⌕ Search...</div>
          <div className="bell">🔔</div>
        </div>
      </header>

      <div className="stats-grid cards-four">
        <MetricBox label="TOTAL BEDS" value="138" note="across all wards" />
        <MetricBox label="OCCUPIED" value="112" note="81% occupancy" />
        <MetricBox label="AVAILABLE" value="26" note="ready for admission" />
        <MetricBox label="AWAITING DISCHARGE" value="9" note="discharge today" />
      </div>

      <div className="table-card admissions-panel">
        <div className="panel-header with-action">
          <h3>Current Admissions</h3>
          <button className="primary-btn small-btn">+ Admit Patient</button>
        </div>

        <table>
          <thead>
            <tr>
              <th>Patient</th>
              <th>Ward</th>
              <th>Bed No.</th>
              <th>Doctor</th>
              <th>Admitted</th>
              <th>Days</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {admissions.map((a) => (
              <tr key={a.patient}>
                <td>
                  <div className="patient-name-wrap">
                    <strong>{a.patient}</strong>
                    <small>{a.condition}</small>
                  </div>
                </td>
                <td>{a.ward}</td>
                <td>{a.bed}</td>
                <td>{a.doctor}</td>
                <td>{a.admitted}</td>
                <td>{a.days}</td>
                <td><span className={`pill ${a.status === 'Critical' ? 'critical' : 'active'}`}>{a.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default AdmissionsPage;
