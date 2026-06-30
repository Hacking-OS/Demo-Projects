import { useEffect, useState } from "react";
import { api } from "../../api";
import { Order, OrderStatus } from "../../types";
import { fmtMoney, statusLabel } from "../../components/Shared";

const STATUSES: OrderStatus[] = [
  "PENDING", "CONFIRMED", "PREPARING", "READY", "DELIVERED", "CANCELLED",
];

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);

  const load = () => {
    api.admin.getOrders().then(setOrders).catch(console.error);
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: number, status: OrderStatus) => {
    await api.admin.updateOrderStatus(id, status);
    load();
  };

  return (
    <div>
      <div className="page-header"><h2>Orders</h2></div>
      <div className="orders-list">
        {orders.map((order) => (
          <article key={order.id} className="card order-card admin">
            <div className="order-card-header">
              <div>
                <strong>#{order.id}</strong>
                <span className="muted"> · {order.guestName ?? order.user?.name} · {order.guestPhone ?? "—"}</span>
              </div>
              <select
                className="input sm"
                value={order.status}
                onChange={(e) => updateStatus(order.id, e.target.value as OrderStatus)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{statusLabel(s)}</option>
                ))}
              </select>
            </div>
            <ul className="order-items-list compact">
              {order.items.map((item) => (
                <li key={item.id}>{item.quantity}× {item.product?.name} ({fmtMoney(item.price)})</li>
              ))}
            </ul>
            <div className="order-card-footer">
              <span>{order.discountCode ? `Code: ${order.discountCode} · ` : ""}{fmtMoney(order.totalAmount)}</span>
              <span className="muted">{new Date(order.createdAt).toLocaleString()}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
