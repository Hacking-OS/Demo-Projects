import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export function PublicLayout() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const location = useLocation();
  const navClass = (path: string) =>
    location.pathname === path ? "nav-link active" : "nav-link";

  return (
    <div className="app-layout public-layout">
      <header className="header public-header">
        <Link to="/" className="brand">
          <span className="brand-icon">🍽</span>
          <div>
            <h1>Savor & Co</h1>
            <span>Fine dining, delivered</span>
          </div>
        </Link>
        <nav className="nav">
          <Link to="/" className={navClass("/")}>Home</Link>
          <Link to="/menu" className={navClass("/menu")}>Menu</Link>
          <Link to="/offers" className={navClass("/offers")}>Offers</Link>
          <Link to="/track" className={navClass("/track")}>Track Order</Link>
          <Link to="/contact" className={navClass("/contact")}>Contact</Link>
          <Link to="/cart" className="nav-link cart-link">
            Cart {count > 0 && <span className="badge">{count}</span>}
          </Link>
          {user ? (
            <>
              {user.role === "ADMIN" ? (
                <Link to="/admin" className="nav-link">Admin</Link>
              ) : (
                <Link to="/my-orders" className="nav-link">My Orders</Link>
              )}
              <button type="button" className="btn outline sm" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <Link to="/login" className="btn primary sm">Sign In</Link>
          )}
        </nav>
      </header>
      <main className="main"><Outlet /></main>
      <footer className="site-footer">
        <p>© {new Date().getFullYear()} Savor & Co — Order online or visit us downtown.</p>
      </footer>
    </div>
  );
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const isDashboard = location.pathname === "/admin";
  const navClass = (path: string, exact = false) =>
    (exact ? isDashboard : location.pathname.startsWith(path))
      ? "nav-link active"
      : "nav-link";

  return (
    <div className="app-layout admin-layout">
      <header className="header admin-header">
        <div className="brand">
          <h1>Restaurant Admin</h1>
          <span>{user?.name}</span>
        </div>
        <nav className="nav">
          <Link to="/admin" className={navClass("/admin", true)}>Dashboard</Link>
          <Link to="/admin/products" className={navClass("/admin/products")}>Menu</Link>
          <Link to="/admin/orders" className={navClass("/admin/orders")}>Orders</Link>
          <Link to="/admin/discounts" className={navClass("/admin/discounts")}>Discounts</Link>
          <Link to="/admin/users" className={navClass("/admin/users")}>Users</Link>
          <Link to="/" className="nav-link">View Site</Link>
          <button type="button" className="btn outline sm" onClick={logout}>Logout</button>
        </nav>
      </header>
      <main className="main"><Outlet /></main>
    </div>
  );
}
