import { FormEvent, useCallback, useEffect, useState } from "react";
import { Category, Product, ProductFilters } from "../../types";
import { api } from "../../api";
import { emptyFilters, ProductFiltersBar } from "../../components/ProductFiltersBar";
import { StockBadge, formatMoney } from "../../components/Shared";

export function AdminProductsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [filters, setFilters] = useState<ProductFilters>(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  useEffect(() => {
    api.getCategories().then(setCategories).catch(console.error);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setProducts(await api.admin.getProducts(filters));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load().catch(console.error);
  }, [load]);

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this product?")) return;
    try {
      await api.admin.deleteProduct(id);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Product Management</h2>
          <p className="subtitle">{products.length} products — add via image URL (no upload)</p>
        </div>
        <button
          type="button"
          className="btn primary"
          onClick={() => { setEditing(null); setShowForm(true); }}
        >
          Add Product
        </button>
      </div>

      <ProductFiltersBar
        categories={categories}
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(emptyFilters)}
      />

      {loading ? (
        <p className="muted">Loading products...</p>
      ) : (
        <div className="table-wrap card">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="table-product">
                      <img src={p.imageUrl} alt={p.name} className="product-thumb" />
                      <div>
                        <strong>{p.name}</strong>
                        <div className="muted">{p.description}</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.category?.name} › {p.subCategory?.name}</td>
                  <td>${formatMoney(p.price)}</td>
                  <td>{p.stock}</td>
                  <td><StockBadge stock={p.stock} status={p.stockStatus} /></td>
                  <td>
                    <button type="button" className="btn outline" onClick={() => { setEditing(p); setShowForm(true); }}>Edit</button>
                    <button type="button" className="btn danger" onClick={() => handleDelete(p.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <ProductForm
          categories={categories}
          product={editing}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSaved={() => { setShowForm(false); setEditing(null); load(); }}
        />
      )}
    </div>
  );
}

function ProductForm({
  categories,
  product,
  onClose,
  onSaved,
}: {
  categories: Category[];
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [stock, setStock] = useState(product ? String(product.stock) : "0");
  const [imageUrl, setImageUrl] = useState(
    product?.imageUrl ?? "https://picsum.photos/seed/new-product/400/300"
  );
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ? String(product.categoryId) : ""
  );
  const [subCategoryId, setSubCategoryId] = useState(
    product?.subCategoryId ? String(product.subCategoryId) : ""
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selectedCategory = categories.find((c) => c.id === Number(categoryId));
  const subcategories = selectedCategory?.subcategories ?? [];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const body = {
        name,
        description,
        price: parseFloat(price),
        stock: parseInt(stock, 10),
        imageUrl,
        categoryId: Number(categoryId),
        subCategoryId: Number(subCategoryId),
      };
      if (product) {
        await api.admin.updateProduct(product.id, body);
      } else {
        await api.admin.createProduct(body);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <h3>{product ? "Edit Product" : "Add Product"}</h3>
        <form onSubmit={handleSubmit} className="form">
          {error && <div className="alert error">{error}</div>}
          <label>Name<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
          <label>Description<input value={description} onChange={(e) => setDescription(e.target.value)} /></label>
          <label>
            Image URL
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              required
              placeholder="https://picsum.photos/seed/my-product/400/300"
            />
          </label>
          {imageUrl && <img src={imageUrl} alt="Preview" className="product-image preview-image" />}
          <label>Price<input type="number" step="0.01" min="0" value={price} onChange={(e) => setPrice(e.target.value)} required /></label>
          <label>Stock<input type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} required /></label>
          <label>
            Category
            <select
              value={categoryId}
              onChange={(e) => { setCategoryId(e.target.value); setSubCategoryId(""); }}
              required
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label>
            Subcategory
            <select
              value={subCategoryId}
              onChange={(e) => setSubCategoryId(e.target.value)}
              required
              disabled={!categoryId}
            >
              <option value="">Select subcategory</option>
              {subcategories.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </label>
          <div className="modal-actions">
            <button type="button" className="btn outline" onClick={onClose}>Cancel</button>
            <button type="submit" disabled={submitting} className="btn primary">{submitting ? "Saving..." : "Save"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
