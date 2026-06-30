import { FormEvent, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import { Order } from "../types";
import { Alert, fmtMoney, statusLabel } from "../components/Shared";

export function TrackOrderPage() {
  const [params] = useSearchParams();
  const [orderId, setOrderId] = useState(params.get("id") ?? "");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchOrder = async (id: string, guestPhone?: string) => {
    setError("");
    setLoading(true);
    try {
      const data = await api.trackOrder(parseInt(id, 10), guestPhone || undefined);
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : "Could not find order");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = params.get("id");
    if (id) fetchOrder(id);
  }, [params]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (orderId) fetchOrder(orderId, phone);
  };

  return (
    <div className="track-page">
      <div className="page-header">
        <div>
          <h2>Track Your Order</h2>
          <p className="muted">Enter your order number. Guests may also verify with phone number.</p>
        </div>
      </div>

      <form className="card track-form" onSubmit={handleSubmit}>
        <label>
          Order number
          <input className="input" value={orderId} onChange={(e) => setOrderId(e.target.value)} required />
        </label>
        <label>
          Phone (guest orders)
          <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Optional for logged-in users" />
        </label>
        <button type="submit" className="btn primary" disabled={loading}>
          {loading ? "Looking up..." : "Track Order"}
        </button>
      </form>

      {error && <Alert type="error">{error}</Alert>}

      {order && (
        <div className="card order-detail">
          <div className="order-detail-header">
            <h3>Order #{order.id}</h3>
            <span className={`status-pill status-${order.status.toLowerCase()}`}>
              {statusLabel(order.status)}
            </span>
          </div>
          <p className="muted">Placed {new Date(order.createdAt).toLocaleString()}</p>
          <ul className="order-items-list">
            {order.items.map((item) => (
              <li key={item.id}>
                {item.quantity}× {item.product?.name ?? "Item"} — {fmtMoney(Number(item.price) * item.quantity)}
              </li>
            ))}
          </ul>
          <div className="summary compact">
            <div><span>Subtotal</span><span>{fmtMoney(order.subtotal)}</span></div>
            {Number(order.discountAmount) > 0 && (
              <div><span>Discount ({order.discountCode})</span><span>−{fmtMoney(order.discountAmount)}</span></div>
            )}
            <div className="total-line"><span>Total</span><strong>{fmtMoney(order.totalAmount)}</strong></div>
          </div>
        </div>
      )}
    </div>
  );
}
