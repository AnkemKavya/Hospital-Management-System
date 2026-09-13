import { appointments } from '../../data/mockData';
import './AppointmentsPage.css';

function AppointmentsPage() {
  return (
    <>
      <header className="topbar">
        <div>
          <h1>Appointments</h1>
          <p>Today — Sep 11, 2026</p>
        </div>
        <div className="topbar-right">
          <div className="searchbox">⌕ Search...</div>
          <div className="bell">🔔</div>
        </div>
      </header>

      <div className="summary-row">
        <div className="summary-box blue"><span>Today</span><strong>82</strong></div>
        <div className="summary-box green"><span>Confirmed</span><strong>61</strong></div>
        <div className="summary-box orange"><span>Pending</span><strong>14</strong></div>
      </div>

      <div className="table-card appointments-panel">
        <div className="panel-header with-action">
          <h3>Upcoming Appointments</h3>
          <button className="primary-btn small-btn">+ Book</button>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Patient</th>
              <th>Doctor</th>
              <th>Date</th>
              <th>Time</th>
              <th>Type</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((a) => (
              <tr key={a.id}>
                <td>{a.id}</td>
                <td>{a.patient}</td>
                <td>{a.doctor}</td>
                <td>{a.date}</td>
                <td>{a.time}</td>
                <td>{a.type}</td>
                <td><span className={`pill ${a.status === 'Confirmed' ? 'active' : a.status === 'In Progress' ? 'warning' : 'soft'}`}>{a.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default AppointmentsPage;
