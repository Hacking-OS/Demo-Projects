import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { DashboardStats, Purchase } from "../types";
import { fmtMoney, fmtDate } from "../components/Shared";
import { StatusSelect } from "../components/StatusSelect";
import { PurchaseStatus } from "../types";

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [dues, setDues] = useState<Purchase[]>([]);

  const loadDues = () => api.getDues().then(setDues).catch(console.error);

  useEffect(() => {
    api.getStats().then(setStats).catch(console.error);
    loadDues();
  }, []);

  const handleStatusChange = async (purchaseId: number, status: PurchaseStatus) => {
    await api.updatePurchaseStatus(purchaseId, status);
    loadDues();
    api.getStats().then(setStats).catch(console.error);
  };

  if (!stats) return <p>Loading dashboard...</p>;

  const topDues = dues.slice(0, 5);

  return (
    <div>
      <div className="page-header">
        <h2>Dashboard</h2>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Customers</span>
          <strong>{stats.customerCount}</strong>
        </div>
        <div className="stat-card">
          <span>Total Sales</span>
          <strong>{fmtMoney(stats.totalSales)}</strong>
        </div>
        <div className="stat-card">
          <span>Collected</span>
          <strong className="text-success">{fmtMoney(stats.totalCollected)}</strong>
        </div>
        <div className="stat-card highlight">
          <span>Outstanding</span>
          <strong>{fmtMoney(stats.totalOutstanding)}</strong>
        </div>
        <div className="stat-card danger">
          <span>Overdue ({stats.overdueCount})</span>
          <strong>{fmtMoney(stats.overdueAmount)}</strong>
        </div>
      </div>

      <section className="section card">
        <div className="section-header">
          <h3>Due Soon / Overdue</h3>
          <Link to="/dues">View all →</Link>
        </div>
        {topDues.length === 0 ? (
          <p className="muted">No outstanding balances — all caught up!</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Description</th>
                  <th>Due</th>
                  <th>Balance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {topDues.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/customers/${p.customer?.id ?? p.customerId}`}>
                        {p.customer?.name}
                      </Link>
                    </td>
                    <td>{p.description}</td>
                    <td>{fmtDate(p.dueDate)}</td>
                    <td>{fmtMoney(p.balanceDue)}</td>
                    <td>
                      <StatusSelect
                        value={p.status}
                        onChange={(status) => handleStatusChange(p.id, status)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
