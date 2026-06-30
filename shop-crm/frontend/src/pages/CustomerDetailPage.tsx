import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { CustomerDetail } from "../types";
import { Alert, fmtMoney, fmtDate } from "../components/Shared";
import { StatusSelect } from "../components/StatusSelect";
import { PurchaseStatus } from "../types";

export function CustomerDetailPage() {
  const { id } = useParams();
  const customerId = Number(id);

  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [error, setError] = useState("");
  const [noteText, setNoteText] = useState("");
  const [purchaseForm, setPurchaseForm] = useState({
    description: "",
    totalAmount: "",
    paidAmount: "",
    dueDate: "",
  });
  const [paymentAmounts, setPaymentAmounts] = useState<Record<number, string>>({});

  const load = () => {
    api.getCustomer(customerId).then(setCustomer).catch(console.error);
  };

  useEffect(() => {
    if (customerId) load();
  }, [customerId]);

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      await api.createNote({ customerId, content: noteText.trim() });
      setNoteText("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add note");
    }
  };

  const handleDeleteNote = async (noteId: number) => {
    if (!confirm("Delete this note?")) return;
    await api.deleteNote(noteId);
    load();
  };

  const handleAddPurchase = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api.createPurchase({
        customerId,
        description: purchaseForm.description,
        totalAmount: Number(purchaseForm.totalAmount),
        paidAmount: purchaseForm.paidAmount ? Number(purchaseForm.paidAmount) : 0,
        dueDate: purchaseForm.dueDate || null,
      });
      setPurchaseForm({ description: "", totalAmount: "", paidAmount: "", dueDate: "" });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add purchase");
    }
  };

  const handlePayment = async (purchaseId: number) => {
    const amount = Number(paymentAmounts[purchaseId]);
    if (!amount) return;
    setError("");
    try {
      await api.recordPayment(purchaseId, { amount });
      setPaymentAmounts((prev) => ({ ...prev, [purchaseId]: "" }));
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    }
  };

  const handleStatusChange = async (purchaseId: number, status: PurchaseStatus) => {
    setError("");
    try {
      await api.updatePurchaseStatus(purchaseId, status);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  if (!customer) return <p>Loading customer...</p>;

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/customers" className="back-link">← Customers</Link>
          <h2>{customer.name}</h2>
          <p className="muted">{customer.phone}{customer.email ? ` · ${customer.email}` : ""}</p>
          {customer.address && <p className="muted">{customer.address}</p>}
        </div>
        <div className="summary-pills">
          <span className="pill">Spent {fmtMoney(customer.summary.totalSpent)}</span>
          <span className={`pill ${customer.summary.totalDue > 0 ? "pill-danger" : "pill-success"}`}>
            Due {fmtMoney(customer.summary.totalDue)}
          </span>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className="detail-grid">
        <section className="card">
          <h3>Purchase History</h3>
          <form className="inline-form" onSubmit={handleAddPurchase}>
            <input className="input" placeholder="What they bought" value={purchaseForm.description} onChange={(e) => setPurchaseForm({ ...purchaseForm, description: e.target.value })} required />
            <input className="input narrow" type="number" step="0.01" placeholder="Total $" value={purchaseForm.totalAmount} onChange={(e) => setPurchaseForm({ ...purchaseForm, totalAmount: e.target.value })} required />
            <input className="input narrow" type="number" step="0.01" placeholder="Paid $" value={purchaseForm.paidAmount} onChange={(e) => setPurchaseForm({ ...purchaseForm, paidAmount: e.target.value })} />
            <input className="input narrow" type="date" value={purchaseForm.dueDate} onChange={(e) => setPurchaseForm({ ...purchaseForm, dueDate: e.target.value })} title="Due date" />
            <button type="submit" className="btn primary sm">Add</button>
          </form>

          <div className="purchase-list">
            {customer.purchases.map((p) => (
              <article key={p.id} className="purchase-item">
                <div className="purchase-header">
                  <div>
                    <strong>{p.description}</strong>
                    <span className="muted"> · {fmtDate(p.purchaseDate)}</span>
                  </div>
                  <StatusSelect
                    value={p.status}
                    onChange={(status) => handleStatusChange(p.id, status)}
                  />
                </div>
                <div className="purchase-amounts">
                  <span>Total {fmtMoney(p.totalAmount)}</span>
                  <span>Paid {fmtMoney(p.paidAmount)}</span>
                  <span className={p.balanceDue > 0 ? "text-danger" : ""}>Due {fmtMoney(p.balanceDue)}</span>
                  {p.dueDate && <span>Due by {fmtDate(p.dueDate)}</span>}
                </div>
                {p.balanceDue > 0 && (
                  <div className="payment-row">
                    <input
                      className="input narrow"
                      type="number"
                      step="0.01"
                      placeholder={`Pay up to ${p.balanceDue.toFixed(2)}`}
                      value={paymentAmounts[p.id] ?? ""}
                      onChange={(e) => setPaymentAmounts({ ...paymentAmounts, [p.id]: e.target.value })}
                    />
                    <button type="button" className="btn outline sm" onClick={() => handlePayment(p.id)}>
                      Record Payment
                    </button>
                  </div>
                )}
                {p.payments && p.payments.length > 0 && (
                  <ul className="payment-history">
                    {p.payments.map((pay) => (
                      <li key={pay.id}>{fmtDate(pay.paidAt)} — {fmtMoney(pay.amount)}{pay.note ? ` (${pay.note})` : ""}</li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
            {customer.purchases.length === 0 && <p className="muted">No purchases yet.</p>}
          </div>
        </section>

        <section className="card">
          <h3>Customer Notes</h3>
          <form className="note-form" onSubmit={handleAddNote}>
            <textarea
              className="input"
              rows={3}
              placeholder="Add a note about this customer..."
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
            />
            <button type="submit" className="btn primary sm">Add Note</button>
          </form>
          <div className="notes-list">
            {customer.notes.map((note) => (
              <article key={note.id} className="note-item">
                <p>{note.content}</p>
                <div className="note-meta">
                  <span>{new Date(note.createdAt).toLocaleString()}</span>
                  <button type="button" className="btn ghost sm" onClick={() => handleDeleteNote(note.id)}>Delete</button>
                </div>
              </article>
            ))}
            {customer.notes.length === 0 && <p className="muted">No notes yet.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
