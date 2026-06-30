import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const sections = [
  { label: "Overview", hash: "overview" },
  { label: "Transactions", hash: "transactions" },
  { label: "Categories", hash: "categories" },
  { label: "Activity", hash: "activity" },
];

function scrollToHash(hash: string) {
  const element = document.getElementById(hash);
  if (element) {
    element.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const currentSection = location.hash.replace("#", "") || "overview";

  useEffect(() => {
    if (location.pathname === "/dashboard" && location.hash) {
      const element = document.getElementById(location.hash.replace("#", ""));
      element?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [location.pathname, location.hash]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/dashboard" className="brand">
          <div className="brand-mark">EM</div>
          <div>
            <strong>Expense Manager</strong>
            <span>Finance dashboard</span>
          </div>
        </Link>

        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
            Dashboard
          </NavLink>
          {sections.map((section) => (
            <button
              key={section.hash}
              type="button"
              className={`sidebar-link ${currentSection === section.hash ? "active" : ""}`}
              onClick={() => {
                if (location.pathname !== "/dashboard") {
                  window.location.href = `/dashboard#${section.hash}`;
                  return;
                }
                scrollToHash(section.hash);
                window.history.replaceState(null, "", `#${section.hash}`);
              }}
            >
              {section.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-panel">
          <p>Signed in as</p>
          <strong>{user?.name}</strong>
          <span>{user?.email}</span>
          <button type="button" className="btn secondary full-width" onClick={logout}>
            Logout
          </button>
        </div>
      </aside>

      <div className="app-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">Personal finance</p>
            <h1>{user?.name ? `Welcome back, ${user.name}` : "Expense Manager"}</h1>
          </div>
          <div className="topbar-actions">
            <span className="status-pill">Live overview</span>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>

        <footer className="footer">
          <span>Expense Manager</span>
          <span>Track credit, debit, categories, and balance in one place.</span>
          <span>{new Date().getFullYear()}</span>
        </footer>
      </div>
    </div>
  );
}
