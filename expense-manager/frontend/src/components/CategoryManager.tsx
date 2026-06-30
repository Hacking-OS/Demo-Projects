import { FormEvent, useCallback, useEffect, useState } from "react";
import { TransactionType, Category } from "../types";
import { api } from "../api";

interface Props {
  onUpdated: () => void;
}

export function CategoryManager({ onUpdated }: Props) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [type, setType] = useState<TransactionType>("DEBIT");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const data = await api.getCategories();
    setCategories(data);
  }, []);

  useEffect(() => {
    load().catch(console.error);
  }, [load]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.createCategory({ name: name.trim(), type });
      setName("");
      await load();
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this custom category?")) return;
    try {
      await api.deleteCategory(id);
      await load();
      onUpdated();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  const defaults = categories.filter((c) => c.isDefault);
  const custom = categories.filter((c) => !c.isDefault);

  return (
    <section className="card">
      <h2>Categories</h2>

      <form onSubmit={handleSubmit} className="form inline-form">
        {error && <div className="alert error">{error}</div>}

        <label>
          Name
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g. Subscriptions"
          />
        </label>

        <label>
          Type
          <select value={type} onChange={(e) => setType(e.target.value as TransactionType)}>
            <option value="DEBIT">Debit</option>
            <option value="CREDIT">Credit</option>
          </select>
        </label>

        <button type="submit" disabled={submitting} className="btn primary">
          {submitting ? "Adding..." : "Add Category"}
        </button>
      </form>

      <div className="category-lists">
        <div>
          <h3>Default Categories</h3>
          <ul className="category-list">
            {defaults.map((c) => (
              <li key={c.id} className={`tag ${c.type.toLowerCase()}`}>
                {c.name}
                <span className="badge">{c.type}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3>Your Custom Categories</h3>
          {custom.length === 0 ? (
            <p className="muted">No custom categories yet.</p>
          ) : (
            <ul className="category-list">
              {custom.map((c) => (
                <li key={c.id} className={`tag ${c.type.toLowerCase()}`}>
                  {c.name}
                  <span className="badge">{c.type}</span>
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => handleDelete(c.id)}
                    title="Delete"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
