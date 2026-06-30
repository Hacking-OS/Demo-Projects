import { FormEvent, useCallback, useEffect, useState } from "react";
import { TransactionType, Category } from "../types";
import { api } from "../api";

interface Props {
  onUpdated: () => void;
}

export function TransactionForm({ onUpdated }: Props) {
  const [type, setType] = useState<TransactionType>("DEBIT");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadCategories = useCallback(async () => {
    const data = await api.getCategories(type);
    setCategories(data);
    setCategoryId((prev) => {
      if (prev && data.some((c) => c.id === Number(prev))) return prev;
      return data[0] ? String(data[0].id) : "";
    });
  }, [type]);

  useEffect(() => {
    loadCategories().catch(console.error);
  }, [loadCategories]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      setError("Enter a valid amount");
      return;
    }

    if (!categoryId) {
      setError("Select a category");
      return;
    }

    setSubmitting(true);
    try {
      await api.createTransaction({
        amount: parsedAmount,
        type,
        categoryId: Number(categoryId),
        description: description.trim() || undefined,
        date,
      });
      setAmount("");
      setDescription("");
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add transaction");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card">
      <h2>Add Transaction</h2>

      <div className="type-toggle">
        <button
          type="button"
          className={type === "CREDIT" ? "active credit" : ""}
          onClick={() => setType("CREDIT")}
        >
          Credit (+)
        </button>
        <button
          type="button"
          className={type === "DEBIT" ? "active debit" : ""}
          onClick={() => setType("DEBIT")}
        >
          Debit (-)
        </button>
      </div>

      <form onSubmit={handleSubmit} className="form">
        {error && <div className="alert error">{error}</div>}

        <label>
          Amount
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            placeholder="0.00"
          />
        </label>

        <label>
          Category
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            {categories.length === 0 ? (
              <option value="">No categories available</option>
            ) : (
              categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.isDefault ? "" : " (custom)"}
                </option>
              ))
            )}
          </select>
        </label>

        <label>
          Date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>

        <label>
          Description (optional)
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What was this for?"
          />
        </label>

        <button type="submit" disabled={submitting} className={`btn ${type === "CREDIT" ? "credit" : "debit"}`}>
          {submitting ? "Saving..." : `Add ${type === "CREDIT" ? "Credit" : "Debit"}`}
        </button>
      </form>
    </section>
  );
}
