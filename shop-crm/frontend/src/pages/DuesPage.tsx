import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Purchase, PurchaseStatus } from "../types";
import { fmtMoney, fmtDate } from "../components/Shared";
import { StatusSelect } from "../components/StatusSelect";

export function DuesPage() {
  const [dues, setDues] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api.getDues().then(setDues).finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleStatusChange = async (purchaseId: number, status: PurchaseStatus) => {
    await api.updatePurchaseStatus(purchaseId, status);
    load();
  };

  const overdue = dues.filter((d) => d.isOverdue);
  const pending = dues.filter((d) => !d.isOverdue);

  if (loading) return <p>Loading dues...</p>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Due Tracking</h2>
          <p className="muted">Outstanding balances sorted by overdue first, then due date</p>
        </div>
      </div>

      {dues.length === 0 ? (
        <div className="card empty-state">
          <p>All balances cleared — no outstanding dues.</p>
        </div>
      ) : (
        <>
          {overdue.length > 0 && (
            <section className="section">
              <h3 className="section-title danger">Overdue ({overdue.length})</h3>
              <DueTable items={overdue} onStatusChange={handleStatusChange} />
            </section>
          )}
          {pending.length > 0 && (
            <section className="section">
              <h3 className="section-title">Upcoming / Partial ({pending.length})</h3>
              <DueTable items={pending} onStatusChange={handleStatusChange} />
            </section>
          )}
        </>
      )}
    </div>
  );
}

function DueTable({
  items,
  onStatusChange,
}: {
  items: Purchase[];
  onStatusChange: (id: number, status: PurchaseStatus) => void;
}) {
  return (
    <div className="table-wrap card">
      <table className="data-table">
        <thead>
          <tr>
            <th>Customer</th>
            <th>Phone</th>
            <th>Purchase</th>
            <th>Total</th>
            <th>Paid</th>
            <th>Balance</th>
            <th>Due Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p.id} className={p.isOverdue ? "row-overdue" : ""}>
              <td>
                <Link to={`/customers/${p.customer?.id ?? p.customerId}`}>
                  {p.customer?.name}
                </Link>
              </td>
              <td>{p.customer?.phone}</td>
              <td>{p.description}</td>
              <td>{fmtMoney(p.totalAmount)}</td>
              <td>{fmtMoney(p.paidAmount)}</td>
              <td className="text-danger"><strong>{fmtMoney(p.balanceDue)}</strong></td>
              <td>{fmtDate(p.dueDate)}</td>
              <td>
                <StatusSelect
                  value={p.status}
                  onChange={(status) => onStatusChange(p.id, status)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
