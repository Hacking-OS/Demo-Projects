import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { CustomerListItem } from "../types";
import { fmtMoney } from "../components/Shared";

export function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerListItem[]>([]);
  const [search, setSearch] = useState("");
  const [hasDueOnly, setHasDueOnly] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [error, setError] = useState("");

  const load = () => {
    api
      .getCustomers({ search: search.trim() || undefined, hasDue: hasDueOnly || undefined })
      .then(setCustomers)
      .catch(console.error);
  };

  useEffect(() => {
    load();
  }, [search, hasDueOnly]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api.createCustomer(form);
      setForm({ name: "", phone: "", email: "", address: "" });
      setShowForm(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add customer");
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Customers</h2>
          <p className="muted">Manage your customer list, purchases, dues & notes</p>
        </div>
        <button type="button" className="btn primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Cancel" : "+ Add Customer"}
        </button>
      </div>

      {showForm && (
        <form className="card form-card" onSubmit={handleCreate}>
          <h3>New Customer</h3>
          {error && <p className="error-text">{error}</p>}
          <div className="form-grid">
            <label>Name *<input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
            <label>Phone *<input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></label>
            <label>Email<input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label>Address<input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
          </div>
          <button type="submit" className="btn primary">Save Customer</button>
        </form>
      )}

      <div className="filters-bar">
        <input
          type="search"
          className="input"
          placeholder="Search name, phone, email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label className="checkbox-label">
          <input type="checkbox" checked={hasDueOnly} onChange={(e) => setHasDueOnly(e.target.checked)} />
          Has outstanding due
        </label>
      </div>

      <div className="table-wrap card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Purchases</th>
              <th>Total Spent</th>
              <th>Due</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td><Link to={`/customers/${c.id}`} className="link-strong">{c.name}</Link></td>
                <td>{c.phone}</td>
                <td>{c.purchaseCount}</td>
                <td>{fmtMoney(c.totalSpent)}</td>
                <td className={c.totalDue > 0 ? "text-danger" : ""}>{fmtMoney(c.totalDue)}</td>
                <td>{c.noteCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {customers.length === 0 && <p className="empty">No customers found.</p>}
      </div>
    </div>
  );
}
