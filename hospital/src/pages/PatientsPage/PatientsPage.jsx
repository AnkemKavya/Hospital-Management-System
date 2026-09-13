import { patientRows } from '../../data/mockData';
import './PatientsPage.css';

function PatientsPage() {
  return (
    <>
      <header className="topbar">
        <div>
          <h1>Patients</h1>
          <p>8 total patients registered</p>
        </div>
        <div className="topbar-right">
          <div className="searchbox">⌕ Search...</div>
          <div className="bell">🔔</div>
        </div>
      </header>

      <div className="toolbar">
        <div className="search-input">⌕ Search patients...</div>
        <div className="tabs">
          <button className="tab active">All</button>
          <button className="tab">Active</button>
          <button className="tab">Critical</button>
          <button className="tab">Discharged</button>
        </div>
        <button className="primary-btn">+ Add Patient</button>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Patient ID</th>
              <th>Name</th>
              <th>Age / Gender</th>
              <th>Blood</th>
              <th>Condition</th>
              <th>Doctor</th>
              <th>Admitted</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {patientRows.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td className="patient-cell">
                  <span className="mini-avatar">{p.initials}</span>
                  <div>
                    <div className="patient-name inline-name">{p.name}</div>
                    <small>{p.email}</small>
                  </div>
                </td>
                <td>{p.age} / {p.gender}</td>
                <td>{p.blood}</td>
                <td>{p.condition}</td>
                <td>{p.doctor}</td>
                <td>{p.admitted}</td>
                <td><span className={`pill ${p.status === 'Critical' ? 'critical' : p.status === 'Discharged' ? 'muted' : 'active'}`}>{p.status}</span></td>
                <td className="actions-cell"><button className="icon-btn">✎</button><button className="icon-btn">🗑</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default PatientsPage;
