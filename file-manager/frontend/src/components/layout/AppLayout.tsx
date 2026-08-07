import { NavLink, Outlet } from "react-router-dom";
import { FolderOpen, Trash2, Shield, LogOut, Moon, Sun, Upload } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

interface AppLayoutProps {
  onUploadClick?: () => void;
}

export function AppLayout({ onUploadClick }: AppLayoutProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const formatBytes = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  return (
    <div className="appShell">
      <aside className="sidebar">
        <div className="brand">
          <FolderOpen size={22} />
          <span>File Manager</span>
        </div>

        <nav className="nav">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "navLink active" : "navLink")}>
            <FolderOpen size={18} /> My Files
          </NavLink>
          <NavLink to="/recycle-bin" className={({ isActive }) => (isActive ? "navLink active" : "navLink")}>
            <Trash2 size={18} /> Recycle Bin
          </NavLink>
          {user?.role === "ADMIN" ? (
            <NavLink to="/admin" className={({ isActive }) => (isActive ? "navLink active" : "navLink")}>
              <Shield size={18} /> Admin
            </NavLink>
          ) : null}
        </nav>

        <div className="sidebarFooter">
          <div className="storageBar">
            <div className="storageLabel">
              Storage: {formatBytes(user?.storageUsedBytes ?? 0)} / {formatBytes(user?.storageQuotaBytes ?? 0)}
            </div>
            <div className="storageTrack">
              <div
                className="storageFill"
                style={{
                  width: `${Math.min(100, ((user?.storageUsedBytes ?? 0) / (user?.storageQuotaBytes ?? 1)) * 100)}%`,
                }}
              />
            </div>
          </div>
          <div className="userRow">
            <div>
              <div className="userName">{user?.name}</div>
              <div className="userRole">{user?.role}</div>
            </div>
          </div>
          <div className="sidebarActions">
            {onUploadClick ? (
              <button type="button" className="btn secondary" onClick={onUploadClick}>
                <Upload size={16} /> Upload
              </button>
            ) : null}
            <button type="button" className="btn iconBtn" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button type="button" className="btn iconBtn" onClick={() => logout()} aria-label="Logout">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <main className="mainContent">
        <Outlet />
      </main>
    </div>
  );
}
