import { Product, StockStatus } from "../types";
import { formatMoney, StarRating, StockBadge, truncate } from "./Shared";

interface Props {
  product: Product;
  onView: (product: Product) => void;
}

function stockStatusFromProduct(product: Product): StockStatus {
  if (product.stockStatus) return product.stockStatus;
  if (product.stock <= 0) return "OUT_OF_STOCK";
  if (product.stock <= 5) return "LOW_STOCK";
  return "IN_STOCK";
}

const PLACEHOLDER_IMG =
  "https://picsum.photos/seed/product-placeholder/400/300";

export function ProductCard({ product, onView }: Props) {
  const status = stockStatusFromProduct(product);

  return (
    <article className="product-card-v2">
      <div className="product-card-media">
        <img
          src={product.imageUrl || PLACEHOLDER_IMG}
          alt={product.name}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = PLACEHOLDER_IMG;
          }}
        />
        <div className="product-card-badge">
          <StockBadge stock={product.stock} status={status} />
        </div>
      </div>

      <div className="product-card-body">
        <p className="category-line">
          {product.category?.name ?? "General"}
          {product.subCategory?.name ? ` · ${product.subCategory.name}` : ""}
        </p>
        <h3>{product.name}</h3>
        <p className="desc clamp-2">
          {truncate(product.description, 100) || "No description available."}
        </p>

        <div className="product-card-meta">
          <span className="price">${formatMoney(product.price)}</span>
          {product.averageRating != null && (
            <span className="rating-line">
              <StarRating rating={Math.round(product.averageRating)} />
              <span className="small muted">({product.reviewCount ?? 0})</span>
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn primary btn-block"
          onClick={() => onView(product)}
        >
          View details
        </button>
      </div>
    </article>
  );
}
