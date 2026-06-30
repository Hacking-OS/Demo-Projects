import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { Alert, fmtMoney } from "../components/Shared";

export function CartPage() {
  const { items, subtotal, updateQty, removeItem, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [guestName, setGuestName] = useState(user?.name ?? "");
  const [guestEmail, setGuestEmail] = useState(user?.email ?? "");
  const [guestPhone, setGuestPhone] = useState(user?.phone ?? "");
  const [discountCode, setDiscountCode] = useState("");
  const [notes, setNotes] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const total = subtotal - discountAmount;

  const applyDiscount = async () => {
    setError("");
    try {
      const result = await api.validateDiscount(discountCode, subtotal);
      setDiscountAmount(result.discountAmount);
      setAppliedCode(result.code);
    } catch (err) {
      setDiscountAmount(0);
      setAppliedCode(null);
      setError(err instanceof Error ? err.message : "Invalid code");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!items.length) return;

    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      const order = await api.createOrder({
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        guestName: user ? undefined : guestName,
        guestEmail: user ? undefined : guestEmail,
        guestPhone: user ? undefined : guestPhone,
        discountCode: appliedCode ?? undefined,
        notes: notes || undefined,
      });
      clearCart();
      setSuccess(`Order #${order.id} placed successfully!`);
      setTimeout(() => navigate(`/track?id=${order.id}`), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (!items.length && !success) {
    return (
      <div className="empty-page">
        <h2>Your cart is empty</h2>
        <p className="muted">Add something delicious from our menu.</p>
        <Link to="/menu" className="btn primary">Browse Menu</Link>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="page-header">
        <h2>Checkout</h2>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <div className="cart-layout">
        <section className="cart-items card">
          <h3>Your Order</h3>
          {items.map((item) => (
            <div key={item.productId} className="cart-row">
              <img src={item.imageUrl} alt="" />
              <div className="cart-row-info">
                <strong>{item.name}</strong>
                <span>{fmtMoney(item.price)} each</span>
              </div>
              <div className="qty-controls">
                <button type="button" onClick={() => updateQty(item.productId, item.quantity - 1)}>−</button>
                <span>{item.quantity}</span>
                <button type="button" onClick={() => updateQty(item.productId, item.quantity + 1)}>+</button>
              </div>
              <strong>{fmtMoney(item.price * item.quantity)}</strong>
              <button type="button" className="btn ghost sm" onClick={() => removeItem(item.productId)}>Remove</button>
            </div>
          ))}
        </section>

        <form className="checkout-form card" onSubmit={handleSubmit}>
          {!user && (
            <>
              <h3>Guest Details</h3>
              <p className="muted small">No account needed. Name and phone are required.</p>
              <label>
                Name *
                <input className="input" value={guestName} onChange={(e) => setGuestName(e.target.value)} required />
              </label>
              <label>
                Phone *
                <input className="input" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} required />
              </label>
              <label>
                Email (optional)
                <input type="email" className="input" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} />
              </label>
            </>
          )}

          <h3>Discount Code</h3>
          <div className="inline-field">
            <input
              className="input"
              placeholder="e.g. WELCOME10"
              value={discountCode}
              onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
            />
            <button type="button" className="btn outline" onClick={applyDiscount}>Apply</button>
          </div>
          {appliedCode && (
            <p className="success-text">Code {appliedCode} applied — save {fmtMoney(discountAmount)}</p>
          )}

          <label>
            Order notes
            <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Allergies, delivery instructions..." />
          </label>

          <div className="summary">
            <div><span>Subtotal</span><span>{fmtMoney(subtotal)}</span></div>
            {discountAmount > 0 && (
              <div className="discount-line"><span>Discount</span><span>−{fmtMoney(discountAmount)}</span></div>
            )}
            <div className="total-line"><span>Total</span><strong>{fmtMoney(total)}</strong></div>
          </div>

          <button type="submit" className="btn primary full" disabled={submitting}>
            {submitting ? "Placing order..." : "Place Order"}
          </button>
        </form>
      </div>
    </div>
  );
}
