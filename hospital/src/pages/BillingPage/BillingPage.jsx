import MetricBox from '../../components/MetricBox/MetricBox';
import { billingRows } from '../../data/mockData';
import './BillingPage.css';

function BillingPage() {
  return (
    <>
      <header className="topbar">
        <div>
          <h1>Billing</h1>
          <p>Financial records and invoices</p>
        </div>
        <div className="topbar-right">
          <div className="searchbox">⌕ Search...</div>
          <div className="bell">🔔</div>
        </div>
      </header>

      <div className="stats-grid cards-four">
        <MetricBox label="TOTAL INVOICED" value="$148,920" color="dark" />
        <MetricBox label="COLLECTED" value="$121,040" color="green" />
        <MetricBox label="OUTSTANDING" value="$27,880" color="red" />
        <MetricBox label="THIS MONTH" value="$18,200" color="blue" />
      </div>

      <div className="table-card billing-panel">
        <div className="panel-header with-action">
          <h3>Recent Invoices</h3>
          <button className="primary-btn small-btn">+ New Invoice</button>
        </div>
        <table>
          <thead>
            <tr>
              <th>Invoice ID</th>
              <th>Patient</th>
              <th>Date</th>
              <th>Service</th>
              <th>Total</th>
              <th>Insurance</th>
              <th>Balance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {billingRows.map((b) => (
              <tr key={b.invoice}>
                <td>{b.invoice}</td>
                <td>{b.patient}</td>
                <td>{b.date}</td>
                <td>{b.service}</td>
                <td>{b.total}</td>
                <td>{b.insurance}</td>
                <td>{b.balance}</td>
                <td><span className={`pill ${b.status === 'Paid' ? 'active' : b.status === 'Partial' ? 'warning' : 'critical'}`}>{b.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default BillingPage;
