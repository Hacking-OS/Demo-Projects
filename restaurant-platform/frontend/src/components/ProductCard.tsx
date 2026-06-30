import { Product } from "../types";

interface Props {
  product: Product;
  onAdd: (product: Product) => void;
}

export function ProductCard({ product, onAdd }: Props) {
  const price = Number(product.price);

  return (
    <article className="product-card">
      <div className="product-image">
        <img src={product.imageUrl} alt={product.name} loading="lazy" />
        {product.isFeatured && <span className="tag featured">Featured</span>}
      </div>
      <div className="product-body">
        {product.category && (
          <span className="product-category">{product.category.name}</span>
        )}
        <h3>{product.name}</h3>
        {product.description && <p className="muted">{product.description}</p>}
        <div className="product-footer">
          <strong>${price.toFixed(2)}</strong>
          <button type="button" className="btn primary sm" onClick={() => onAdd(product)}>
            Add to Cart
          </button>
        </div>
      </div>
    </article>
  );
}
