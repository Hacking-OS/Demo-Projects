import { FormEvent, useEffect, useState } from "react";
import { api } from "../../api";
import { CreateDiscountInput, Discount, DiscountType } from "../../types";
import { fmtMoney } from "../../components/Shared";

const empty: CreateDiscountInput = {
  code: "",
  description: "",
  type: "PERCENTAGE",
  value: 10,
  minOrder: 0,
  isActive: true,
};

export function AdminDiscountsPage() {
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [form, setForm] = useState<CreateDiscountInput>(empty);
  const [editingId, setEditingId] = useState<number | null>(null);

  const load = () => {
    api.admin.getDiscounts().then(setDiscounts).catch(console.error);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await api.admin.updateDiscount(editingId, form);
    } else {
      await api.admin.createDiscount(form);
    }
    setForm(empty);
    setEditingId(null);
    load();
  };

  const startEdit = (d: Discount) => {
    setEditingId(d.id);
    setForm({
      code: d.code,
      description: d.description ?? "",
      type: d.type,
      value: Number(d.value),
      minOrder: Number(d.minOrder),
      isActive: d.isActive,
    });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this discount?")) return;
    await api.admin.deleteDiscount(id);
    load();
  };

  return (
    <div>
      <div className="page-header"><h2>Discounts</h2></div>

      <form className="card admin-form" onSubmit={handleSubmit}>
        <h3>{editingId ? "Edit Discount" : "New Discount"}</h3>
        <div className="form-grid">
          <label>Code<input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required /></label>
          <label>Type
            <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as DiscountType })}>
              <option value="PERCENTAGE">Percentage</option>
              <option value="FIXED">Fixed amount</option>
            </select>
          </label>
          <label>Value<input type="number" step="0.01" className="input" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} required /></label>
          <label>Min order<input type="number" step="0.01" className="input" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: Number(e.target.value) })} /></label>
          <label className="full">Description<input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <label><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label>
        </div>
        <button type="submit" className="btn primary">{editingId ? "Update" : "Create"}</button>
      </form>

      <div className="table-wrap card">
        <table className="data-table">
          <thead>
            <tr><th>Code</th><th>Description</th><th>Value</th><th>Min</th><th>Used</th><th></th></tr>
          </thead>
          <tbody>
            {discounts.map((d) => (
              <tr key={d.id}>
                <td><code>{d.code}</code></td>
                <td>{d.description}</td>
                <td>{d.type === "PERCENTAGE" ? `${Number(d.value)}%` : fmtMoney(d.value)}</td>
                <td>{fmtMoney(d.minOrder)}</td>
                <td>{d.usageCount ?? 0}</td>
                <td className="actions">
                  <button type="button" className="btn ghost sm" onClick={() => startEdit(d)}>Edit</button>
                  <button type="button" className="btn ghost sm" onClick={() => handleDelete(d.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
