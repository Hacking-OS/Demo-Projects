import { useEffect, useState } from "react";
import { api } from "../../api";
import { DashboardStats } from "../../types";
import { fmtMoney } from "../../components/Shared";

export function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    api.admin.getStats().then(setStats).catch(console.error);
  }, []);

  if (!stats) return <p>Loading dashboard...</p>;

  return (
    <div>
      <div className="page-header"><h2>Dashboard</h2></div>
      <div className="stats-grid">
        <div className="stat-card"><span>Total Orders</span><strong>{stats.totalOrders}</strong></div>
        <div className="stat-card"><span>Pending</span><strong>{stats.pendingOrders}</strong></div>
        <div className="stat-card"><span>Active Menu Items</span><strong>{stats.activeProducts}</strong></div>
        <div className="stat-card"><span>Registered Users</span><strong>{stats.totalUsers}</strong></div>
        <div className="stat-card wide"><span>Revenue</span><strong>{fmtMoney(stats.totalRevenue)}</strong></div>
      </div>
    </div>
  );
}
