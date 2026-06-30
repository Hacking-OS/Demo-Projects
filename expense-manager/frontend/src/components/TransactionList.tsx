import { useCallback, useEffect, useState } from "react";
import { Transaction, Summary } from "../types";
import { api } from "../api";

interface Props {
  refreshKey: number;
}

export function TransactionList({ refreshKey }: Props) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [txns, sum] = await Promise.all([
        api.getTransactions(),
        api.getSummary(),
      ]);
      setTransactions(txns);
      setSummary(sum);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load().catch(console.error);
  }, [load, refreshKey]);

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this transaction?")) return;
    try {
      await api.deleteTransaction(id);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  const formatMoney = (n: number | string) =>
    Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <section className="card">
      <h2>Overview</h2>

      {summary && (
        <div className="summary-grid">
          <div className="summary-item credit">
            <span>Total Credit</span>
            <strong>${formatMoney(summary.totalCredit)}</strong>
          </div>
          <div className="summary-item debit">
            <span>Total Debit</span>
            <strong>${formatMoney(summary.totalDebit)}</strong>
          </div>
          <div className={`summary-item balance ${summary.balance >= 0 ? "positive" : "negative"}`}>
            <span>Balance</span>
            <strong>${formatMoney(summary.balance)}</strong>
          </div>
        </div>
      )}

      <h3>Recent Transactions</h3>

      {loading ? (
        <p className="muted">Loading...</p>
      ) : transactions.length === 0 ? (
        <p className="muted">No transactions yet. Add your first credit or debit above.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Category</th>
                <th>Description</th>
                <th>Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td>{new Date(t.date).toLocaleDateString()}</td>
                  <td>
                    <span className={`pill ${t.type.toLowerCase()}`}>{t.type}</span>
                  </td>
                  <td>{t.category.name}</td>
                  <td>{t.description || "—"}</td>
                  <td className={t.type === "CREDIT" ? "amount credit" : "amount debit"}>
                    {t.type === "CREDIT" ? "+" : "-"}${formatMoney(t.amount)}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => handleDelete(t.id)}
                      title="Delete"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
