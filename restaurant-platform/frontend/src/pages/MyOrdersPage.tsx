import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Order } from "../types";
import { fmtMoney, statusLabel } from "../components/Shared";

export function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getMyOrders().then(setOrders).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading orders...</p>;

  return (
    <div>
      <div className="page-header">
        <h2>My Orders</h2>
      </div>

      {orders.length === 0 ? (
        <div className="empty-page">
          <p>No orders yet.</p>
          <Link to="/menu" className="btn primary">Order Now</Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article key={order.id} className="card order-card">
              <div className="order-card-header">
                <div>
                  <strong>Order #{order.id}</strong>
                  <span className="muted"> · {new Date(order.createdAt).toLocaleString()}</span>
                </div>
                <span className={`status-pill status-${order.status.toLowerCase()}`}>
                  {statusLabel(order.status)}
                </span>
              </div>
              <ul className="order-items-list compact">
                {order.items.map((item) => (
                  <li key={item.id}>{item.quantity}× {item.product?.name}</li>
                ))}
              </ul>
              <div className="order-card-footer">
                <strong>{fmtMoney(order.totalAmount)}</strong>
                <Link to={`/track?id=${order.id}`}>Track →</Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
