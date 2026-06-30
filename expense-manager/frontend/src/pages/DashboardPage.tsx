import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { TransactionForm } from "../components/TransactionForm";
import { CategoryManager } from "../components/CategoryManager";
import { TransactionList } from "../components/TransactionList";

export function DashboardPage() {
  const { user } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);

  const handleUpdated = () => setRefreshKey((k) => k + 1);

  return (
    <div className="dashboard">
      <section className="hero-card" id="overview">
        <div>
          <p className="eyebrow">Financial snapshot</p>
          <h2>Control your personal cash flow with a cleaner, faster view.</h2>
          <p className="subtitle">Welcome, {user?.name}. Use the sections below to add data, manage categories, and review activity.</p>
        </div>
        <div className="hero-metrics">
          <div>
            <span>Credit</span>
            <strong>Fast entry</strong>
          </div>
          <div>
            <span>Debit</span>
            <strong>Track spend</strong>
          </div>
          <div>
            <span>Balance</span>
            <strong>Live summary</strong>
          </div>
        </div>
      </section>

      <section className="dashboard-grid" id="transactions">
        <div className="column">
          <TransactionForm onUpdated={handleUpdated} />
        </div>
        <div className="column wide">
          <TransactionList refreshKey={refreshKey} />
        </div>
      </section>

      <section className="dashboard-grid single-column" id="categories">
        <CategoryManager onUpdated={handleUpdated} />
      </section>

      <section className="dashboard-grid single-column" id="activity">
        <div className="card activity-card">
          <h2>Activity Feed</h2>
          <p className="muted">Recent actions are reflected automatically through the summary, transaction table, and category management cards.</p>
        </div>
      </section>
    </div>
  );
}
