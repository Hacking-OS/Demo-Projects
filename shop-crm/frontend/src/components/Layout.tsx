import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navClass = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`)
      ? "nav-link active"
      : "nav-link";

  return (
    <div className="app-layout">
      <header className="header">
        <div className="brand">
          <h1>{user?.shopName || "Shop CRM"}</h1>
          <span>{user?.name}</span>
        </div>
        <nav className="nav">
          <Link to="/" className={location.pathname === "/" ? "nav-link active" : "nav-link"}>Dashboard</Link>
          <Link to="/customers" className={navClass("/customers")}>Customers</Link>
          <Link to="/dues" className={navClass("/dues")}>Due Tracking</Link>
          <button type="button" className="btn outline sm" onClick={logout}>
            Logout
          </button>
        </nav>
      </header>
      <main className="main"><Outlet /></main>
    </div>
  );
}
