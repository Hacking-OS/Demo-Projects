import { useCallback, useEffect, useState } from "react";
import { Order, OrderStatus } from "../../types";
import { api } from "../../api";
import { formatMoney } from "../../components/Shared";

const STATUS_OPTIONS: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setOrders(await api.admin.getOrders());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load().catch(console.error);
  }, [load]);

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    try {
      await api.admin.updateOrderStatus(orderId, status);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleDeleteOrder = async (id: number) => {
    if (!confirm("Delete this order?")) return;
    try {
      await api.admin.deleteOrder(id);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>All Orders</h2>
          <p className="subtitle">Manage order status across all customers</p>
        </div>
      </div>

      {loading ? (
        <p className="muted">Loading orders...</p>
      ) : orders.length === 0 ? (
        <p className="muted">No orders yet.</p>
      ) : (
        <div className="order-list">
          {orders.map((o) => (
            <article key={o.id} className="card order-item">
              <div className="order-head">
                <strong>Order #{o.id}</strong>
                <span className={`status ${o.status.toLowerCase()}`}>{o.status}</span>
              </div>
              <p className="muted">
                {o.user?.name} ({o.user?.email}) — {new Date(o.createdAt).toLocaleString()}
              </p>
              <ul>
                {o.items.map((item) => (
                  <li key={item.id}>
                    {item.product.name} × {item.quantity} — ${formatMoney(item.price)}
                  </li>
                ))}
              </ul>
              <p><strong>Total: ${formatMoney(o.totalAmount)}</strong></p>
              <div className="order-actions">
                <select
                  value={o.status}
                  onChange={(e) => handleStatusChange(o.id, e.target.value as OrderStatus)}
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                {(o.status === "PENDING" || o.status === "CANCELLED") && (
                  <button type="button" className="btn danger" onClick={() => handleDeleteOrder(o.id)}>
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
