import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CartItem, Order, Product } from "../../types";
import { api } from "../../api";
import {
  formatMoney,
  formatOrderDate,
  orderStatusLabel,
} from "../../components/Shared";

type Tab = "shop" | "history";

export function ShopOrdersPage() {
  const [tab, setTab] = useState<Tab>("shop");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, o] = await Promise.all([api.getProducts(), api.getOrders()]);
      setProducts(p);
      setOrders(o);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load().catch(console.error);
  }, [load]);

  const inStockProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => p.inStock)
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q)
      );
  }, [products, search]);

  const cartCount = cart.reduce((n, c) => n + c.quantity, 0);
  const cartTotal = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);
  const pendingOrders = orders.filter((o) => o.status === "PENDING").length;

  const addToCart = (product: Product) => {
    if (!product.inStock) return;
    setError("");
    setSuccess("");
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === product.id);
      if (existing) {
        const nextQty = existing.quantity + 1;
        if (nextQty > product.stock) {
          setError(`Only ${product.stock} available for ${product.name}`);
          return prev;
        }
        return prev.map((c) =>
          c.productId === product.id ? { ...c, quantity: nextQty } : c
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: Number(product.price),
          quantity: 1,
          stock: product.stock,
          imageUrl: product.imageUrl,
        },
      ];
    });
  };

  const changeQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.productId !== productId) return c;
          const quantity = Math.max(1, Math.min(c.stock, c.quantity + delta));
          return { ...c, quantity };
        })
        .filter((c) => c.quantity > 0)
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      setError("Your cart is empty. Add products first.");
      return;
    }
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await api.createOrder(
        cart.map((c) => ({ productId: c.productId, quantity: c.quantity }))
      );
      setCart([]);
      setSuccess("Order placed successfully! Track it in Order History.");
      setTab("history");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelOrder = async (id: number) => {
    if (!confirm("Cancel this order? Items will return to stock.")) return;
    try {
      await api.cancelOrder(id);
      setSuccess("Order cancelled.");
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Cancel failed");
    }
  };

  return (
    <div className="page shop-orders-page">
      <div className="page-header">
        <div>
          <h2>My Orders</h2>
          <p className="subtitle">Shop, checkout, and track your deliveries</p>
        </div>
      </div>

      <div className="order-stats">
        <div className="mini-stat">
          <span>Cart items</span>
          <strong>{cartCount}</strong>
        </div>
        <div className="mini-stat">
          <span>Pending orders</span>
          <strong>{pendingOrders}</strong>
        </div>
        <div className="mini-stat accent">
          <span>Cart total</span>
          <strong>${formatMoney(cartTotal)}</strong>
        </div>
      </div>

      {success && <div className="alert success">{success}</div>}
      {error && <div className="alert error">{error}</div>}

      <div className="order-tabs">
        <button
          type="button"
          className={`order-tab ${tab === "shop" ? "active" : ""}`}
          onClick={() => setTab("shop")}
        >
          Shop & Cart
          {cartCount > 0 && <span className="tab-badge">{cartCount}</span>}
        </button>
        <button
          type="button"
          className={`order-tab ${tab === "history" ? "active" : ""}`}
          onClick={() => setTab("history")}
        >
          Order History
          {orders.length > 0 && <span className="tab-badge muted">{orders.length}</span>}
        </button>
      </div>

      {tab === "shop" ? (
        <div className="shop-cart-layout">
          <section className="card shop-panel">
            <div className="panel-head">
              <h3>Add to cart</h3>
              <input
                type="search"
                className="search-input"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {loading ? (
              <div className="shop-product-grid">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="shop-product-card skeleton" />
                ))}
              </div>
            ) : inStockProducts.length === 0 ? (
              <div className="empty-state">
                <p>No in-stock products match your search.</p>
                <Link to="/shop/products" className="btn outline">
                  Browse all products
                </Link>
              </div>
            ) : (
              <div className="shop-product-grid">
                {inStockProducts.map((p) => {
                  const inCart = cart.find((c) => c.productId === p.id);
                  return (
                    <article key={p.id} className="shop-product-card">
                      <img src={p.imageUrl} alt={p.name} loading="lazy" />
                      <div className="shop-product-body">
                        <h4>{p.name}</h4>
                        <p className="muted small">{p.category?.name}</p>
                        <div className="shop-product-foot">
                          <span className="price">${formatMoney(p.price)}</span>
                          {inCart ? (
                            <span className="in-cart-label">{inCart.quantity} in cart</span>
                          ) : (
                            <button
                              type="button"
                              className="btn primary btn-sm"
                              onClick={() => addToCart(p)}
                            >
                              Add
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="card cart-panel">
            <h3>Your cart</h3>
            {cart.length === 0 ? (
              <div className="empty-state compact">
                <p className="muted">Cart is empty</p>
                <p className="small muted">Pick products from the left to get started.</p>
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder}>
                <ul className="cart-items">
                  {cart.map((c) => (
                    <li key={c.productId} className="cart-item">
                      {c.imageUrl && (
                        <img src={c.imageUrl} alt={c.name} className="cart-item-img" />
                      )}
                      <div className="cart-item-info">
                        <strong>{c.name}</strong>
                        <span className="muted small">${formatMoney(c.price)} each</span>
                        <div className="qty-stepper">
                          <button
                            type="button"
                            className="qty-btn"
                            onClick={() => changeQty(c.productId, -1)}
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>
                          <span>{c.quantity}</span>
                          <button
                            type="button"
                            className="qty-btn"
                            onClick={() => changeQty(c.productId, 1)}
                            disabled={c.quantity >= c.stock}
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="cart-item-right">
                        <strong>${formatMoney(c.price * c.quantity)}</strong>
                        <button
                          type="button"
                          className="btn-link danger-link"
                          onClick={() => removeFromCart(c.productId)}
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="cart-summary">
                  <div className="cart-summary-row">
                    <span>Subtotal</span>
                    <span>${formatMoney(cartTotal)}</span>
                  </div>
                  <div className="cart-summary-row total">
                    <span>Total</span>
                    <strong>${formatMoney(cartTotal)}</strong>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn primary btn-block"
                >
                  {submitting ? "Placing order…" : `Place order (${cartCount} items)`}
                </button>
              </form>
            )}
          </aside>
        </div>
      ) : (
        <section className="card history-panel">
          <h3>Order history</h3>
          {loading ? (
            <p className="muted">Loading your orders…</p>
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <p>You haven&apos;t placed any orders yet.</p>
              <button type="button" className="btn primary" onClick={() => setTab("shop")}>
                Start shopping
              </button>
            </div>
          ) : (
            <div className="history-list">
              {orders.map((o) => (
                <article key={o.id} className="history-card">
                  <div className="history-card-head">
                    <div>
                      <strong className="order-id">Order #{o.id}</strong>
                      <p className="muted small">{formatOrderDate(o.createdAt)}</p>
                    </div>
                    <span className={`status ${o.status.toLowerCase()}`}>
                      {orderStatusLabel(o.status)}
                    </span>
                  </div>

                  <ul className="history-items">
                    {o.items.map((item) => (
                      <li key={item.id}>
                        <span>{item.product.name}</span>
                        <span className="muted">× {item.quantity}</span>
                        <span>${formatMoney(Number(item.price) * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="history-card-foot">
                    <strong>Total: ${formatMoney(o.totalAmount)}</strong>
                    {o.status === "PENDING" && (
                      <button
                        type="button"
                        className="btn outline danger-outline"
                        onClick={() => handleCancelOrder(o.id)}
                      >
                        Cancel order
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
