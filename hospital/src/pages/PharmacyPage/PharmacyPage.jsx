import { pharmacyRows } from '../../data/mockData';
import './PharmacyPage.css';

function PharmacyPage() {
  return (
    <>
      <header className="topbar">
        <div>
          <h1>Pharmacy</h1>
          <p>Drug inventory and dispensing</p>
        </div>
        <div className="topbar-right">
          <div className="searchbox">⌕ Search...</div>
          <div className="bell">🔔</div>
        </div>
      </header>

      <div className="table-card pharmacy-panel">
        <div className="panel-header with-action">
          <h3>Drug Inventory</h3>
          <button className="primary-btn small-btn">+ Add Drug</button>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Drug Name</th>
              <th>Category</th>
              <th>Stock</th>
              <th>Reorder Pt.</th>
              <th>Expiry</th>
              <th>Supplier</th>
              <th>Unit Price</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {pharmacyRows.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.name}</td>
                <td>{row.category}</td>
                <td>{row.stock}</td>
                <td>{row.reorder}</td>
                <td>{row.expiry}</td>
                <td>{row.supplier}</td>
                <td>{row.price}</td>
                <td><span className={`pill ${row.status === 'Low Stock' ? 'critical' : 'active'}`}>{row.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default PharmacyPage;
