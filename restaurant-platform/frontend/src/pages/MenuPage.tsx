import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { Product } from "../types";
import { ProductCard } from "../components/ProductCard";
import { useCart } from "../context/CartContext";

export function MenuPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const { addItem } = useCart();

  useEffect(() => {
    api.getMenu().then((cats) => {
      setCategories(cats.map((c) => ({ id: c.id, name: c.name })));
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .getProducts({
        categoryId: categoryId || undefined,
        search: search.trim() || undefined,
      })
      .then(setProducts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [categoryId, search]);

  const handleAdd = (p: Product) => {
    addItem({
      productId: p.id,
      name: p.name,
      price: Number(p.price),
      imageUrl: p.imageUrl,
    });
  };

  const grouped = useMemo(() => {
    if (categoryId || search) return null;
    const map = new Map<string, Product[]>();
    for (const p of products) {
      const cat = p.category?.name ?? "Other";
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(p);
    }
    return map;
  }, [products, categoryId, search]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Our Menu</h2>
          <p className="muted">Order without signing in — create an account anytime for order history.</p>
        </div>
      </div>

      <div className="filters-bar">
        <input
          type="search"
          placeholder="Search dishes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input"
        />
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : "")}
          className="input"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <p>Loading menu...</p>
      ) : grouped ? (
        Array.from(grouped.entries()).map(([cat, items]) => (
          <section key={cat} className="menu-section">
            <h3>{cat}</h3>
            <div className="product-grid">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} onAdd={handleAdd} />
              ))}
            </div>
          </section>
        ))
      ) : (
        <div className="product-grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} onAdd={handleAdd} />
          ))}
        </div>
      )}

      {!loading && products.length === 0 && (
        <p className="empty">No dishes match your filters.</p>
      )}
    </div>
  );
}
