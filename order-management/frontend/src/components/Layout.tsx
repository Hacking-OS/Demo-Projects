import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function UserLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navClass = (path: string) =>
    location.pathname.startsWith(path) ? "nav-link active" : "nav-link";

  return (
    <div className="app-layout user-layout">
      <header className="header">
        <div className="brand">
          <h1>Order Shop</h1>
          <span>Welcome, {user?.name}</span>
        </div>
        <nav className="nav">
          <Link to="/shop/products" className={navClass("/shop/products")}>Products</Link>
          <Link to="/shop/orders" className={navClass("/shop/orders")}>My Orders</Link>
          <button type="button" className="btn outline" onClick={logout}>Logout</button>
        </nav>
      </header>
      <main className="main"><Outlet /></main>
    </div>
  );
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const isDashboard =
    location.pathname === "/admin" || location.pathname === "/admin/";
  const navClass = (path: string, exact = false) =>
    (exact ? isDashboard : location.pathname.startsWith(path))
      ? "nav-link active"
      : "nav-link";

  return (
    <div className="app-layout admin-layout">
      <header className="header admin-header">
        <div className="brand">
          <h1>Admin Panel</h1>
          <span>{user?.name}</span>
        </div>
        <nav className="nav">
          <Link to="/admin" className={navClass("/admin", true)}>Dashboard</Link>
          <Link to="/admin/products" className={navClass("/admin/products")}>Products</Link>
          <Link to="/admin/orders" className={navClass("/admin/orders")}>Orders</Link>
          <Link to="/admin/users" className={navClass("/admin/users")}>Users</Link>
          <button type="button" className="btn outline" onClick={logout}>Logout</button>
        </nav>
      </header>
      <main className="main"><Outlet /></main>
    </div>
  );
}
