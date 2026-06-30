import { useCallback, useEffect, useMemo, useState } from "react";
import { Category, Product, ProductFilters } from "../../types";
import { api } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { emptyFilters, ProductFiltersBar } from "../../components/ProductFiltersBar";
import { ProductCard } from "../../components/ProductCard";
import { ProductDetailModal } from "../../components/ProductDetailModal";

const PAGE_SIZE = 12;

export function ShopProductsPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [filters, setFilters] = useState<ProductFilters>(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.getCategories().then(setCategories).catch(console.error);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setProducts(await api.getProducts(filters));
      setPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products");
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const visibleProducts = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return products.slice(start, start + PAGE_SIZE);
  }, [products, page]);

  return (
    <div className="page shop-products-page">
      <div className="page-header">
        <div>
          <h2>Browse Products</h2>
          <p className="subtitle">
            {loading
              ? "Loading products…"
              : `${products.length} product${products.length === 1 ? "" : "s"} available`}
          </p>
        </div>
      </div>

      <ProductFiltersBar
        categories={categories}
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(emptyFilters)}
      />

      {error && <div className="alert error">{error}</div>}

      <section className="products-section" aria-label="Product list">
        {loading ? (
          <div className="product-grid">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="product-card-v2 skeleton" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="empty-state card">
            <h3>No products found</h3>
            <p className="muted">Try adjusting your filters or search term.</p>
            <button
              type="button"
              className="btn outline"
              onClick={() => setFilters(emptyFilters)}
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <>
            <div className="product-grid">
              {visibleProducts.map((p) => (
                <ProductCard key={p.id} product={p} onView={setSelected} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="pagination">
                <button
                  type="button"
                  className="btn outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </button>
                <span className="pagination-info">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  className="btn outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {selected && user && (
        <ProductDetailModal
          productId={selected.id}
          userId={user.id}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
