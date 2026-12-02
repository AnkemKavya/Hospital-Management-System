import { useEffect, useMemo, useRef, useState } from 'react';
import { FiBell, FiSearch, FiX, FiCheck } from 'react-icons/fi';
import { useHospital } from '../../context/HospitalContext';
import { formatINR } from '../../utils/currency';
import './TopBar.css';

function TopBar({ title, subtitle }) {
  const {
    visiblePatients,
    doctors,
    visibleAppointments,
    visibleAdmissions,
    visibleInvoices,
    pharmacy,
    visibleLabRequests,
    visibleStaff,
    permissions,
    settings,
    navigateTo,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useHospital();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const results = [];
    const allowed = new Set(permissions.pages);

    if (allowed.has('Patients')) {
      visiblePatients.forEach((p) => {
        if (
          p.name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          String(p.condition || '').toLowerCase().includes(q) ||
          String(p.doctor || '').toLowerCase().includes(q) ||
          String(p.phone || '').toLowerCase().includes(q)
        ) {
          results.push({
            key: `pat-${p.id}`,
            category: 'Patient',
            title: p.name,
            meta: `${p.id} · ${p.condition || 'Patient'} · ${p.status}`,
            page: 'Patients',
            query: p.id,
          });
        }
      });
    }

    if (allowed.has('Doctors')) {
      doctors.forEach((d) => {
        if (
          d.name.toLowerCase().includes(q) ||
          d.specialty.toLowerCase().includes(q) ||
          String(d.department || '').toLowerCase().includes(q) ||
          d.status.toLowerCase().includes(q) ||
          String(d.id || '').toLowerCase().includes(q)
        ) {
          results.push({
            key: `doc-${d.id || d.name}`,
            category: 'Doctor',
            title: d.name,
            meta: `${d.department || d.specialty} · ${d.status} (${d.days})`,
            page: 'Doctors',
            query: d.name,
          });
        }
      });
    }

    if (allowed.has('Appointments')) {
      visibleAppointments.forEach((a) => {
        if (
          a.id.toLowerCase().includes(q) ||
          a.patient.toLowerCase().includes(q) ||
          a.doctor.toLowerCase().includes(q) ||
          String(a.department || '').toLowerCase().includes(q) ||
          a.type.toLowerCase().includes(q) ||
          a.status.toLowerCase().includes(q)
        ) {
          results.push({
            key: `apt-${a.id}`,
            category: 'Appointment',
            title: `${a.id} — ${a.patient}`,
            meta: `${a.doctor} · ${a.date} ${a.time} · ${a.status}`,
            page: 'Appointments',
            query: a.id,
          });
        }
      });
    }

    if (allowed.has('Admissions')) {
      visibleAdmissions.forEach((a) => {
        if (
          String(a.id || '').toLowerCase().includes(q) ||
          a.patient.toLowerCase().includes(q) ||
          String(a.admissionCategory || a.ward).toLowerCase().includes(q) ||
          a.bed.toLowerCase().includes(q) ||
          a.condition.toLowerCase().includes(q)
        ) {
          results.push({
            key: `adm-${a.id || a.bed}`,
            category: 'Admission',
            title: a.patient,
            meta: `${a.admissionCategory || a.ward} (${a.bed}) · ${a.condition} · ${a.status}`,
            page: 'Admissions',
            query: a.patient,
          });
        }
      });
    }

    if (allowed.has('Billing')) {
      visibleInvoices.forEach((inv) => {
        if (
          inv.invoice.toLowerCase().includes(q) ||
          inv.patient.toLowerCase().includes(q) ||
          inv.service.toLowerCase().includes(q) ||
          inv.status.toLowerCase().includes(q)
        ) {
          results.push({
            key: `inv-${inv.invoice}`,
            category: 'Invoice',
            title: `${inv.invoice} — ${inv.patient}`,
            meta: `${inv.service} · ${formatINR(inv.total)} · ${inv.status}`,
            page: 'Billing',
            query: inv.invoice,
          });
        }
      });
    }

    if (allowed.has('Pharmacy')) {
      pharmacy.forEach((med) => {
        if (
          med.id.toLowerCase().includes(q) ||
          med.name.toLowerCase().includes(q) ||
          med.category.toLowerCase().includes(q) ||
          med.supplier.toLowerCase().includes(q)
        ) {
          results.push({
            key: `med-${med.id}`,
            category: 'Pharmacy',
            title: med.name,
            meta: `${med.id} · ${med.stock} units · ${formatINR(med.price, { forceDecimals: true })}`,
            page: 'Pharmacy',
            query: med.id,
          });
        }
      });
    }

    if (allowed.has('Laboratory')) {
      visibleLabRequests.forEach((lab) => {
        if (
          lab.id.toLowerCase().includes(q) ||
          lab.patient.toLowerCase().includes(q) ||
          lab.test.toLowerCase().includes(q) ||
          lab.orderedBy.toLowerCase().includes(q)
        ) {
          results.push({
            key: `lab-${lab.id}`,
            category: 'Lab',
            title: `${lab.id} — ${lab.test}`,
            meta: `${lab.patient} · ${lab.orderedBy} · ${lab.status}`,
            page: 'Laboratory',
            query: lab.id,
          });
        }
      });
    }

    if (allowed.has('Staff')) {
      visibleStaff.forEach((stf) => {
        if (
          stf.id.toLowerCase().includes(q) ||
          stf.name.toLowerCase().includes(q) ||
          stf.department.toLowerCase().includes(q) ||
          stf.designation.toLowerCase().includes(q)
        ) {
          results.push({
            key: `stf-${stf.id}`,
            category: 'Staff',
            title: stf.name,
            meta: `${stf.id} · ${stf.designation} (${stf.department})`,
            page: 'Staff',
            query: stf.id,
          });
        }
      });
    }

    return results.slice(0, 12);
  }, [
    query,
    permissions.pages,
    visiblePatients,
    doctors,
    visibleAppointments,
    visibleAdmissions,
    visibleInvoices,
    pharmacy,
    visibleLabRequests,
    visibleStaff,
  ]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const handleSelectResult = (res) => {
    navigateTo(res.page, { query: res.query, category: res.category });
    setSearchOpen(false);
    setQuery('');
  };

  const handleNotificationClick = (notif) => {
    markNotificationRead(notif.id);
    if (notif.page) {
      navigateTo(notif.page);
    }
    setNotifOpen(false);
  };

  return (
    <header className="topbar" ref={containerRef}>
      <div>
        <div className="topbar-title-row">
          <h1>{title}</h1>
          <span className="topbar-hospital-badge">
            <span>{settings.hospital.logoText || '❤'}</span>
            <strong>{settings.hospital.name || 'Medix HMS'}</strong>
          </span>
        </div>
        <p>{subtitle}</p>
      </div>

      <div className="topbar-right">
        <div className="topbar-search-wrap">
          <div className="searchbox">
            <FiSearch className="searchbox-icon" />
            <input
              type="text"
              className="searchbox-input"
              aria-label="Global search"
              placeholder="Search accessible records..."
              value={query}
              onFocus={() => {
                setSearchOpen(true);
                setNotifOpen(false);
              }}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
                setNotifOpen(false);
              }}
            />
            {query ? (
              <button
                type="button"
                className="searchbox-clear"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('');
                  setSearchOpen(false);
                }}
              >
                <FiX />
              </button>
            ) : null}
          </div>

          {searchOpen && query.trim() ? (
            <div className="topbar-dropdown search-dropdown" role="listbox" aria-label="Search results">
              <div className="dropdown-header">
                <span>Search Results</span>
                <span className="dropdown-count">{searchResults.length} found</span>
              </div>
              {searchResults.length > 0 ? (
                <div className="dropdown-list">
                  {searchResults.map((res) => (
                    <button
                      key={res.key}
                      type="button"
                      className="dropdown-item"
                      onClick={() => handleSelectResult(res)}
                    >
                      <span className="dropdown-tag">{res.category}</span>
                      <div className="dropdown-item-body">
                        <strong>{res.title}</strong>
                        <small>{res.meta}</small>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="dropdown-empty">
                  No matching records found for &ldquo;{query}&rdquo;.
                </div>
              )}
            </div>
          ) : null}
        </div>

        <div className="topbar-notif-wrap">
          <button
            type="button"
            className="bell"
            aria-label="Notifications"
            aria-expanded={notifOpen}
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setSearchOpen(false);
            }}
          >
            <FiBell />
            {unreadCount > 0 ? (
              <span className="notif-badge" aria-label={`${unreadCount} unread notifications`}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            ) : null}
          </button>

          {notifOpen ? (
            <div className="topbar-dropdown notif-dropdown" role="region" aria-label="Notifications panel">
              <div className="dropdown-header">
                <span>Notifications ({unreadCount} unread)</span>
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    className="dropdown-action-btn"
                    onClick={markAllNotificationsRead}
                  >
                    <FiCheck /> Mark all read
                  </button>
                ) : null}
              </div>

              {notifications.length > 0 ? (
                <div className="dropdown-list">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`notif-item ${notif.read ? 'read' : 'unread'} severity-${notif.severity}`}
                    >
                      <button
                        type="button"
                        className="notif-item-main"
                        onClick={() => handleNotificationClick(notif)}
                      >
                        <div className="notif-item-top">
                          <strong>{notif.title}</strong>
                          <span>{notif.time}</span>
                        </div>
                        <p>{notif.description}</p>
                        <div className="notif-item-status">
                          <span className={`notif-dot ${notif.read ? 'is-read' : ''}`} />
                          <span>{notif.read ? 'Read' : 'Unread'} · {notif.page}</span>
                        </div>
                      </button>
                      {!notif.read ? (
                        <button
                          type="button"
                          className="notif-mark-btn"
                          title="Mark as read"
                          aria-label={`Mark ${notif.title} as read`}
                          onClick={() => markNotificationRead(notif.id)}
                        >
                          <FiCheck />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="dropdown-empty">No notifications right now.</div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}

export default TopBar;
