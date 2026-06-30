import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Product, Discount } from "../types";
import { ProductCard } from "../components/ProductCard";
import { useCart } from "../context/CartContext";
import { fmtMoney } from "../components/Shared";

export function HomePage() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const { addItem } = useCart();

  useEffect(() => {
    api.getFeatured().then(setFeatured).catch(console.error);
    api.getDiscounts().then(setDiscounts).catch(console.error);
  }, []);

  const handleAdd = (p: Product) => {
    addItem({
      productId: p.id,
      name: p.name,
      price: Number(p.price),
      imageUrl: p.imageUrl,
    });
  };

  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">Welcome to Savor & Co</p>
          <h2>Fresh ingredients. Bold flavors. Delivered to your door.</h2>
          <p className="hero-text">
            Browse our menu, apply exclusive discounts, and order as a guest — no account required.
          </p>
          <div className="hero-actions">
            <Link to="/menu" className="btn primary">View Menu</Link>
            <Link to="/contact" className="btn outline light">Send Us a Message</Link>
          </div>
        </div>
      </section>

      {discounts.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2>Current Offers</h2>
            <Link to="/offers">See all offers →</Link>
          </div>
          <div className="offer-grid">
            {discounts.slice(0, 3).map((d) => (
              <div key={d.id} className="offer-card">
                <span className="offer-code">{d.code}</span>
                <p>{d.description}</p>
                <small>Min order {fmtMoney(d.minOrder)}</small>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-header">
          <h2>Chef's Picks</h2>
          <Link to="/menu">Full menu →</Link>
        </div>
        <div className="product-grid">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} onAdd={handleAdd} />
          ))}
        </div>
      </section>
    </div>
  );
}
