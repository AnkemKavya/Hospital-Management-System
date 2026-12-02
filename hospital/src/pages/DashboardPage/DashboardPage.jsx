import { useMemo, useState } from 'react';
import {
  FiUsers,
  FiUserCheck,
  FiCalendar,
  FiDollarSign,
  FiClock,
  FiPlus,
  FiFileText,
} from 'react-icons/fi';
import TopBar from '../../components/TopBar/TopBar';
import StatCard from '../../components/StatCard/StatCard';
import { useHospital } from '../../context/HospitalContext';
import './Dashboard.css';

const statIcons = {
  'TOTAL PATIENTS': <FiUsers />,
  'ACTIVE DOCTORS': <FiUserCheck />,
  "TODAY'S APPOINTMENTS": <FiCalendar />,
  'MONTHLY REVENUE': <FiDollarSign />,
};

const calendarDays = [
  { key: 'Sep 11', dayNum: '11', weekday: 'Fri', fullDate: 'Sep 11, 2026' },
  { key: 'Sep 12', dayNum: '12', weekday: 'Sat', fullDate: 'Sep 12, 2026' },
  { key: 'Sep 13', dayNum: '13', weekday: 'Sun', fullDate: 'Sep 13, 2026' },
  { key: 'Sep 14', dayNum: '14', weekday: 'Mon', fullDate: 'Sep 14, 2026' },
  { key: 'Sep 15', dayNum: '15', weekday: 'Tue', fullDate: 'Sep 15, 2026' },
  { key: 'Sep 16', dayNum: '16', weekday: 'Wed', fullDate: 'Sep 16, 2026' },
];

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return path;
}

function DashboardPage() {
  const {
    dashboardStats,
    recentPatients,
    wardOccupancy,
    liveAlerts,
    patients,
    admissions,
    appointments,
    permissions,
    navigateTo,
  } = useHospital();

  const [timeframe, setTimeframe] = useState('Year');
  const [selectedChartIdx, setSelectedChartIdx] = useState(8);
  const [selectedDayKey, setSelectedDayKey] = useState('Sep 12');

  const occupiedBeds = useMemo(
    () => wardOccupancy.reduce((sum, ward) => sum + ward.current, 0),
    [wardOccupancy]
  );
  const totalBeds = useMemo(
    () => wardOccupancy.reduce((sum, ward) => sum + ward.total, 0),
    [wardOccupancy]
  );
  const totalPatientsCount = useMemo(
    () => Number(String(dashboardStats[0]?.value || '0').replace(/[^0-9]/g, '')) || 0,
    [dashboardStats]
  );

  const chartSeries = useMemo(() => {
    const augPatientCount = patients.filter((p) => String(p.admitted).startsWith('Aug')).length;
    const sepPatientCount = patients.filter((p) => String(p.admitted).startsWith('Sep')).length;
    const sepAdmissionsCount = admissions.filter((a) => String(a.admitted).startsWith('Sep')).length;

    if (timeframe === 'Week') {
      const days = ['Sep 8', 'Sep 9', 'Sep 10', 'Sep 11', 'Sep 12', 'Sep 13', 'Sep 14'];
      return days.map((day) => {
        const patientsOnDay =
          patients.filter((p) => String(p.admitted).startsWith(day)).length +
          appointments.filter((a) => String(a.date).startsWith(day) && a.status !== 'Cancelled').length;
        const inpatientsOnDay = admissions.filter((a) => String(a.admitted).startsWith(day) && a.status !== 'Discharged').length;
        return {
          label: day.replace('Sep ', 'S'),
          fullLabel: `${day}, 2026`,
          totalPatients: patientsOnDay,
          inpatients: inpatientsOnDay,
        };
      });
    }

    if (timeframe === 'Month') {
      const dates = ['Aug 28', 'Sep 1', 'Sep 3', 'Sep 5', 'Sep 8', 'Sep 9', 'Sep 10', 'Sep 12', 'Sep 13', 'Sep 14'];
      return dates.map((d) => {
        const total =
          patients.filter((p) => String(p.admitted).startsWith(d)).length +
          appointments.filter((a) => String(a.date).startsWith(d) && a.status !== 'Cancelled').length;
        const inpatient = admissions.filter((a) => String(a.admitted).startsWith(d) && a.status !== 'Discharged').length;
        return {
          label: d.replace('Sep ', 'S').replace('Aug ', 'A'),
          fullLabel: `${d}, 2026`,
          totalPatients: total,
          inpatients: inpatient,
        };
      });
    }

    const wardFactors = wardOccupancy.map((w) => w.current / w.total);
    const avgRatio = wardFactors.reduce((acc, r) => acc + r, 0) / wardFactors.length;
    const seasonalWeights = [0.58, 0.64, 0.61, 0.72, 0.68, 0.78, 0.84, 0.76 + augPatientCount * 0.04, 1.0, 0.82, 0.79, 0.86];
    const inpatientWeights = [0.62, 0.58, 0.66, 0.74, 0.69, 0.72, 0.81, 0.75, 1.0, 0.77, 0.73, 0.78];

    return months.map((m, idx) => {
      const isSep = idx === 8;
      const totalVal = isSep
        ? totalPatientsCount
        : Math.round(totalPatientsCount * seasonalWeights[idx] * (0.94 + sepPatientCount * 0.015 * avgRatio));
      const inpatientVal = isSep
        ? occupiedBeds
        : Math.round(occupiedBeds * inpatientWeights[idx] * (0.92 + sepAdmissionsCount * 0.012));

      return {
        label: m,
        fullLabel: `${m} 2026`,
        totalPatients: totalVal,
        inpatients: inpatientVal,
      };
    });
  }, [timeframe, patients, admissions, appointments, wardOccupancy, totalPatientsCount, occupiedBeds]);

  const safeChartIdx = Math.min(selectedChartIdx, chartSeries.length - 1);

  const chartGeometry = useMemo(() => {
    const width = 540;
    const height = 178;
    const padLeft = 36;
    const padRight = 16;
    const padTop = 26;
    const padBottom = 26;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxTotal = Math.max(...chartSeries.map((d) => d.totalPatients), 1);
    const maxInpatient = Math.max(...chartSeries.map((d) => d.inpatients), 1);
    const totalScaleMax = timeframe === 'Year' ? Math.ceil((maxTotal * 1.15) / 100) * 100 : Math.max(maxTotal + 1, 4);
    const inpatientScaleMax = timeframe === 'Year' ? Math.ceil((maxInpatient * 1.2) / 10) * 10 : Math.max(maxInpatient + 1, 4);

    const stepX = chartSeries.length > 1 ? plotW / (chartSeries.length - 1) : 0;

    const totalPoints = chartSeries.map((d, idx) => ({
      x: padLeft + idx * stepX,
      y: padTop + plotH - (d.totalPatients / totalScaleMax) * plotH,
      value: d.totalPatients,
    }));

    const inpatientPoints = chartSeries.map((d, idx) => ({
      x: padLeft + idx * stepX,
      y: padTop + plotH - (d.inpatients / inpatientScaleMax) * plotH,
      value: d.inpatients,
    }));

    const yTicks = [0, 0.5, 1].map((ratio) => ({
      y: padTop + plotH - ratio * plotH,
      label:
        ratio === 0
          ? '0'
          : totalScaleMax >= 1000
            ? `${((totalScaleMax * ratio) / 1000).toFixed(1)}k`
            : `${Math.round(totalScaleMax * ratio)}`,
    }));

    return {
      width,
      height,
      padTop,
      plotH,
      totalPoints,
      inpatientPoints,
      totalPath: buildSmoothPath(totalPoints),
      inpatientPath: buildSmoothPath(inpatientPoints),
      yTicks,
    };
  }, [chartSeries, timeframe]);

  const handleTimeframeChange = (next) => {
    setTimeframe(next);
    if (next === 'Year') setSelectedChartIdx(8);
    else if (next === 'Month') setSelectedChartIdx(7);
    else setSelectedChartIdx(4);
  };

  const selectedDay = calendarDays.find((d) => d.key === selectedDayKey) || calendarDays[1];
  const dayAppointments = useMemo(
    () => appointments.filter((apt) => apt.date === selectedDay.fullDate && apt.status !== 'Cancelled'),
    [appointments, selectedDay.fullDate]
  );

  const activePoint = chartGeometry.totalPoints[safeChartIdx] || chartGeometry.totalPoints[0];
  const activeItem = chartSeries[safeChartIdx] || chartSeries[0];

  return (
    <div className="dashboard-page">
      <TopBar title="Dashboard" subtitle="Thursday, Sep 11, 2026" />

      <div className="quick-actions-bar" aria-label="Quick actions">
        <button
          type="button"
          className="quick-action-pill"
          onClick={() => navigateTo('Patients', { action: 'new' })}
        >
          <FiPlus /> Add Patient
        </button>
        <button
          type="button"
          className="quick-action-pill"
          onClick={() => navigateTo('Appointments', { action: 'new' })}
        >
          <FiCalendar /> Book Appointment
        </button>
        <button
          type="button"
          className="quick-action-pill"
          onClick={() => navigateTo('Admissions', { action: 'new' })}
        >
          <FiPlus /> Admit Patient
        </button>
        {permissions.canCreateInvoices ? (
          <button
            type="button"
            className="quick-action-pill"
            onClick={() => navigateTo('Billing', { action: 'new' })}
          >
            <FiPlus /> New Invoice
          </button>
        ) : null}
        {permissions.pages.includes('Reports') ? (
          <button
            type="button"
            className="quick-action-pill"
            onClick={() => navigateTo('Reports')}
          >
            <FiFileText /> View Reports
          </button>
        ) : null}
      </div>

      <section className="stats-grid cards-four">
        {dashboardStats.map((stat) => (
          <StatCard
            key={stat.label}
            {...stat}
            icon={statIcons[stat.label]}
            onClick={() => {
              if (stat.targetPage && permissions.pages.includes(stat.targetPage)) {
                navigateTo(stat.targetPage);
              }
            }}
          />
        ))}
      </section>

      <section className="dashboard-middle">
        <div className="panel chart-card">
          <div className="chart-head">
            <div>
              <h3>Patient statistics</h3>
              <span className="chart-subtitle">
                {timeframe === 'Year' ? 'Monthly overview (2026)' : timeframe === 'Month' ? 'Aug – Sep records' : 'Sep 8 – Sep 14 activity'}
              </span>
            </div>
            <div className="chart-controls">
              <div className="chart-tabs" role="tablist" aria-label="Chart timeframe">
                {['Week', 'Month', 'Year'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`chart-tab ${timeframe === mode ? 'active' : ''}`}
                    onClick={() => handleTimeframeChange(mode)}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              {permissions.pages.includes('Reports') ? (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => navigateTo('Reports')}
                >
                  Reports ›
                </button>
              ) : null}
            </div>
          </div>

          <div className="chart-canvas-wrap">
            <svg
              className="patient-chart-svg"
              viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
              role="img"
              aria-label="Patient statistics chart"
            >
              <defs>
                <linearGradient id="activeColumnGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#35C99A" stopOpacity="0.32" />
                  <stop offset="55%" stopColor="#16866D" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#104b4f" stopOpacity="0.96" />
                </linearGradient>
              </defs>

              {chartGeometry.yTicks.map((tick) => (
                <g key={tick.label}>
                  <line
                    x1="34"
                    x2={chartGeometry.width - 12}
                    y1={tick.y}
                    y2={tick.y}
                    className="chart-grid-line"
                  />
                  <text x="28" y={tick.y + 3} textAnchor="end" className="chart-axis-text">
                    {tick.label}
                  </text>
                </g>
              ))}

              {chartGeometry.totalPoints.map((pt, idx) => (
                <rect
                  key={chartSeries[idx].label}
                  x={pt.x - 10}
                  y={chartGeometry.padTop}
                  width="20"
                  height={chartGeometry.plotH}
                  rx="10"
                  className={`chart-col-strip ${idx === safeChartIdx ? 'active' : ''}`}
                />
              ))}

              {activePoint ? (
                <rect
                  x={activePoint.x - 9}
                  y={activePoint.y - 4}
                  width="18"
                  height={Math.max(chartGeometry.padTop + chartGeometry.plotH - activePoint.y + 4, 14)}
                  rx="9"
                  fill="url(#activeColumnGrad)"
                />
              ) : null}

              <path d={chartGeometry.inpatientPath} className="chart-line-inpatients" />
              <path d={chartGeometry.totalPath} className="chart-line-total" />

              {activePoint ? (
                <g>
                  <circle cx={activePoint.x} cy={activePoint.y} r="5" className="chart-active-dot" />
                  <g transform={`translate(${Math.min(Math.max(activePoint.x, 54), chartGeometry.width - 54)}, ${Math.max(activePoint.y - 16, 16)})`}>
                    <rect x="-32" y="-11" width="64" height="20" rx="10" className="chart-tooltip-pill" />
                    <text x="0" y="3" textAnchor="middle" className="chart-tooltip-text">
                      {activeItem.totalPatients.toLocaleString('en-IN')}
                    </text>
                  </g>
                </g>
              ) : null}

              {chartGeometry.totalPoints.map((pt, idx) => (
                <g
                  key={`x-${chartSeries[idx].label}`}
                  className="chart-hit-group"
                  onMouseEnter={() => setSelectedChartIdx(idx)}
                  onClick={() => setSelectedChartIdx(idx)}
                >
                  <rect
                    x={pt.x - 16}
                    y={chartGeometry.padTop}
                    width="32"
                    height={chartGeometry.plotH + 22}
                    fill="transparent"
                  />
                  <text
                    x={pt.x}
                    y={chartGeometry.height - 6}
                    textAnchor="middle"
                    className={`chart-axis-text ${idx === safeChartIdx ? 'active' : ''}`}
                  >
                    {chartSeries[idx].label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="chart-legend-row">
            <div className="chart-legend-items">
              <span className="legend-item">
                <i className="legend-dot total" />
                Total Patients ({activeItem.totalPatients.toLocaleString('en-IN')})
              </span>
              <span className="legend-item">
                <i className="legend-dot inpatients" />
                Inpatients ({activeItem.inpatients.toLocaleString('en-IN')})
              </span>
            </div>
            <span className="chart-active-period">{activeItem.fullLabel}</span>
          </div>
        </div>

        <aside className="panel calendar-card">
          <div className="calendar-head">
            <div className="calendar-title">
              <FiCalendar className="calendar-title-icon" />
              <h3>{selectedDay.fullDate}</h3>
            </div>
            <button
              type="button"
              className="calendar-count-badge"
              onClick={() => navigateTo('Appointments')}
            >
              {dayAppointments.length} {dayAppointments.length === 1 ? 'visit' : 'visits'}
            </button>
          </div>

          <div className="calendar-strip" role="listbox" aria-label="Select schedule date">
            {calendarDays.map((day) => {
              const isSelected = day.key === selectedDayKey;
              return (
                <button
                  key={day.key}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`calendar-day-pill ${isSelected ? 'active' : ''}`}
                  onClick={() => setSelectedDayKey(day.key)}
                >
                  <strong>{day.dayNum}</strong>
                  <span>{day.weekday}</span>
                </button>
              );
            })}
          </div>

          <div className="schedule-list">
            {dayAppointments.length > 0 ? (
              dayAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="schedule-row clickable"
                  onClick={() => navigateTo('Appointments', { query: apt.id })}
                >
                  <div className="schedule-time">
                    <FiClock />
                    <span>{apt.time}</span>
                  </div>
                  <div className="schedule-event-card">
                    <div className="schedule-event-top">
                      <strong>{apt.patient}</strong>
                      <span className={`pill ${apt.status === 'Confirmed' ? 'active' : apt.status === 'In Progress' ? 'warning' : 'soft'}`}>
                        {apt.status}
                      </span>
                    </div>
                    <div className="schedule-event-meta">
                      {apt.type} · {apt.doctor}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="schedule-empty">
                No appointments scheduled for {selectedDay.key}. Select Sep 12–14 or book a visit.
              </div>
            )}
          </div>
        </aside>
      </section>

      <div className="dashboard-lower">
        <section className="panel recent-patients">
          <div className="panel-header">
            <h3>Recent Patients</h3>
            <button
              type="button"
              className="text-button"
              onClick={() => navigateTo('Patients')}
            >
              View all ›
            </button>
          </div>
          <div className="patient-list">
            {recentPatients.map((patient) => (
              <div
                className="patient-row clickable"
                key={patient.id || patient.name}
                onClick={() => navigateTo('Patients', { query: patient.name })}
              >
                <div className="patient-avatar">{patient.initials}</div>
                <div className="patient-meta">
                  <div className="patient-name">{patient.name}</div>
                  <div className="patient-condition">{patient.condition} • {patient.doctor}</div>
                </div>
                <div className="patient-date">{patient.date}</div>
                <span className={`status-badge ${patient.status === 'Critical' ? 'critical' : patient.status === 'Discharged' ? 'muted' : 'active'}`}>
                  {patient.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section
          className="panel occupancy-panel clickable"
          onClick={() => navigateTo('Admissions')}
        >
          <div className="compact-panel-head">
            <h3>Ward Occupancy</h3>
            <div className="occupancy-summary">
              <strong>{occupiedBeds}</strong>
              <span>/{totalBeds} beds</span>
            </div>
          </div>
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
          <div className="compact-panel-head">
            <h3>Alerts</h3>
            <span className="alerts-count">{liveAlerts.length} active</span>
          </div>
          <div className="alerts-list">
            {liveAlerts.map((alert) => (
              <div
                key={alert.text}
                className={`alert-row ${alert.type} clickable`}
                onClick={() => {
                  if (alert.targetPage && permissions.pages.includes(alert.targetPage)) {
                    navigateTo(alert.targetPage);
                  }
                }}
              >
                <span className="alert-icon">⚠</span>
                <span>{alert.text}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default DashboardPage;
