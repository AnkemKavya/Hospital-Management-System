import { doctors } from '../../data/mockData';
import './DoctorsPage.css';

function DoctorsPage() {
  return (
    <>
      <header className="topbar">
        <div>
          <h1>Doctors</h1>
          <p>Medical staff directory</p>
        </div>
        <div className="topbar-right">
          <div className="searchbox">⌕ Search...</div>
          <div className="bell">🔔</div>
        </div>
      </header>

      <div className="doctor-grid">
        {doctors.map((doc) => (
          <div className="doctor-card" key={doc.name}>
            <div className="doctor-header">
              <div className="doctor-avatar" style={{ background: '#d7c9ef' }}>{doc.initials}</div>
              <div className="doctor-title">
                <div className="doctor-name">{doc.name}</div>
                <div className="doctor-specialty">{doc.specialty}</div>
              </div>
              <span className={`status-label ${doc.status === 'Available' ? 'available' : doc.status === 'On Leave' ? 'leave' : 'busy'}`}>{doc.status}</span>
            </div>
            <div className="doctor-metrics">
              <div><strong>{doc.patients}</strong><span>Patients</span></div>
              <div><strong>{doc.experience}</strong><span>Experience</span></div>
              <div><strong>★ {doc.rating}</strong><span>Rating</span></div>
            </div>
            <div className="doctor-footer">
              <span>{doc.days}</span>
              <div className="card-actions">
                <button className="secondary-btn">Profile</button>
                <button className="primary-sm">Schedule</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default DoctorsPage;
