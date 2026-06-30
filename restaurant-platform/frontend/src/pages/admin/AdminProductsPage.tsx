import { FormEvent, useEffect, useState } from "react";
import { api } from "../../api";
import { Category, CreateProductInput, Product } from "../../types";
import { fmtMoney } from "../../components/Shared";

const emptyForm: CreateProductInput = {
  name: "",
  description: "",
  price: 0,
  imageUrl: "https://picsum.photos/seed/new-dish/400/300",
  categoryId: 0,
  isAvailable: true,
  isFeatured: false,
};

export function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<CreateProductInput>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = () => {
    api.admin.getProducts().then(setProducts).catch(console.error);
    api.admin.getCategories().then(setCategories).catch(console.error);
  };

  useEffect(load, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        await api.admin.updateProduct(editingId, form);
      } else {
        await api.admin.createProduct(form);
      }
      setForm(emptyForm);
      setEditingId(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    }
  };

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      description: p.description ?? "",
      price: Number(p.price),
      imageUrl: p.imageUrl,
      categoryId: p.categoryId,
      isAvailable: p.isAvailable,
      isFeatured: p.isFeatured,
    });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this menu item?")) return;
    try {
      await api.admin.deleteProduct(id);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div>
      <div className="page-header"><h2>Menu Items</h2></div>
      {error && <p className="error-text">{error}</p>}

      <form className="card admin-form" onSubmit={handleSubmit}>
        <h3>{editingId ? "Edit Item" : "Add Item"}</h3>
        <div className="form-grid">
          <label>Name<input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
          <label>Price<input type="number" step="0.01" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} required /></label>
          <label>Category
            <select className="input" value={form.categoryId || ""} onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })} required>
              <option value="">Select</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Image URL<input className="input" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} required /></label>
          <label className="full">Description<textarea className="input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <label><input type="checkbox" checked={form.isAvailable} onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })} /> Available</label>
          <label><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Featured</label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn primary">{editingId ? "Update" : "Add"}</button>
          {editingId && <button type="button" className="btn outline" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel</button>}
        </div>
      </form>

      <div className="table-wrap card">
        <table className="data-table">
          <thead>
            <tr><th>Name</th><th>Category</th><th>Price</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.category?.name}</td>
                <td>{fmtMoney(p.price)}</td>
                <td>{p.isAvailable ? "Available" : "Hidden"}{p.isFeatured ? " · Featured" : ""}</td>
                <td className="actions">
                  <button type="button" className="btn ghost sm" onClick={() => startEdit(p)}>Edit</button>
                  <button type="button" className="btn ghost sm" onClick={() => handleDelete(p.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
