import { useEffect, useState } from "react";
import { api } from "../api";
import { Discount } from "../types";
import { fmtMoney } from "../components/Shared";

export function OffersPage() {
  const [discounts, setDiscounts] = useState<Discount[]>([]);

  useEffect(() => {
    api.getDiscounts().then(setDiscounts).catch(console.error);
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Special Offers & Discounts</h2>
          <p className="muted">Apply a code at checkout. One code per order.</p>
        </div>
      </div>

      <div className="offer-grid large">
        {discounts.map((d) => (
          <article key={d.id} className="offer-card detailed">
            <div className="offer-top">
              <span className="offer-code">{d.code}</span>
              <span className="offer-value">
                {d.type === "PERCENTAGE"
                  ? `${Number(d.value)}% off`
                  : `${fmtMoney(d.value)} off`}
              </span>
            </div>
            <p>{d.description || "Limited time offer"}</p>
            <ul className="offer-meta">
              <li>Minimum order: {fmtMoney(d.minOrder)}</li>
              {d.expiresAt && (
                <li>Valid until {new Date(d.expiresAt).toLocaleDateString()}</li>
              )}
            </ul>
          </article>
        ))}
      </div>

      {discounts.length === 0 && <p className="empty">No active offers right now.</p>}
    </div>
  );
}
