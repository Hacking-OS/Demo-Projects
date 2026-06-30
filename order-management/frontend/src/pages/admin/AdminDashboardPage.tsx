import { useCallback, useEffect, useState } from "react";
import { DashboardStats } from "../../types";
import { api } from "../../api";
import { StockBadge } from "../../components/Shared";

export function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [lowStockProducts, setLowStockProducts] = useState<
    { id: number; name: string; stock: number; stockStatus: string }[]
  >([]);

  const load = useCallback(async () => {
    const [s, products] = await Promise.all([
      api.admin.getStats(),
      api.admin.getProducts(),
    ]);
    setStats(s);
    setLowStockProducts(
      products.filter((p) => p.stockStatus !== "IN_STOCK").slice(0, 6)
    );
  }, []);

  useEffect(() => {
    load().catch(console.error);
  }, [load]);

  if (!stats) return <p className="muted">Loading dashboard...</p>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Dashboard</h2>
          <p className="subtitle">Overview of your order management system</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><span>Users</span><strong>{stats.totalUsers}</strong></div>
        <div className="stat-card"><span>Products</span><strong>{stats.totalProducts}</strong></div>
        <div className="stat-card"><span>Orders</span><strong>{stats.totalOrders}</strong></div>
        <div className="stat-card warn"><span>Pending Orders</span><strong>{stats.pendingOrders}</strong></div>
        <div className="stat-card danger"><span>Out of Stock</span><strong>{stats.outOfStock}</strong></div>
        <div className="stat-card warn"><span>Low Stock</span><strong>{stats.lowStock}</strong></div>
      </div>

      <section className="card">
        <h3>Inventory Alerts</h3>
        {lowStockProducts.length === 0 ? (
          <p className="muted">All products are well stocked.</p>
        ) : (
          <ul className="alert-list">
            {lowStockProducts.map((p) => (
              <li key={p.id}>
                {p.name}
                <StockBadge stock={p.stock} status={p.stockStatus as "OUT_OF_STOCK" | "LOW_STOCK" | "IN_STOCK"} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
