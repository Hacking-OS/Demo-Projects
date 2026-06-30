import { FormEvent, useCallback, useEffect, useState } from "react";
import { Product, Review } from "../types";
import { api } from "../api";
import {
  formatMoney,
  StarRating,
  StockBadge,
} from "./Shared";

const PLACEHOLDER_IMG =
  "https://picsum.photos/seed/product-placeholder/400/300";

function stockStatus(product: Product) {
  if (product.stockStatus) return product.stockStatus;
  if (product.stock <= 0) return "OUT_OF_STOCK" as const;
  if (product.stock <= 5) return "LOW_STOCK" as const;
  return "IN_STOCK" as const;
}

export function ProductDetailModal({
  productId,
  userId,
  onClose,
}: {
  productId: number;
  userId: number;
  onClose: () => void;
}) {
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    const [p, r] = await Promise.all([
      api.getProduct(productId),
      api.getReviews(productId),
    ]);
    setProduct(p);
    setReviews(r);
    const mine = r.find((rev) => rev.userId === userId);
    if (mine) {
      setRating(mine.rating);
      setComment(mine.comment ?? "");
    }
  }, [productId, userId]);

  useEffect(() => {
    load().catch(console.error);
  }, [load]);

  const handleReview = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSaved(false);
    try {
      await api.saveReview({ productId, rating, comment });
      setSaved(true);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed");
    }
  };

  const handleDeleteReview = async (id: number) => {
    if (!confirm("Delete your review?")) return;
    await api.deleteReview(id);
    setRating(5);
    setComment("");
    setSaved(false);
    await load();
  };

  if (!product) {
    return (
      <div className="modal-overlay">
        <div className="modal product-modal">
          <p className="muted">Loading product…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal product-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          ×
        </button>

        <div className="product-modal-layout">
          <div className="product-modal-image">
            <img
              src={product.imageUrl || PLACEHOLDER_IMG}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.src = PLACEHOLDER_IMG;
              }}
            />
          </div>

          <div className="product-modal-info">
            <p className="category-line">
              {product.category?.name ?? "General"}
              {product.subCategory?.name ? ` · ${product.subCategory.name}` : ""}
            </p>
            <h3>{product.name}</h3>
            <StockBadge stock={product.stock} status={stockStatus(product)} />
            <p className="price lg">${formatMoney(product.price)}</p>
            <p className="desc">{product.description}</p>
          </div>
        </div>

        <div className="product-modal-reviews">
          <h4>Customer reviews ({reviews.length})</h4>
          {reviews.length === 0 ? (
            <p className="muted">No reviews yet. Be the first!</p>
          ) : (
            <ul className="review-list">
              {reviews.map((r) => (
                <li key={r.id}>
                  <div className="review-head">
                    <strong>{r.user.name}</strong>
                    <StarRating rating={r.rating} />
                  </div>
                  <p>{r.comment || "No comment"}</p>
                  {r.userId === userId && (
                    <button
                      type="button"
                      className="btn-link danger-link"
                      onClick={() => handleDeleteReview(r.id)}
                    >
                      Delete my review
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleReview} className="form review-form">
            <h4>Write a review</h4>
            {error && <div className="alert error">{error}</div>}
            {saved && <div className="alert success">Review saved!</div>}
            <label>
              Rating
              <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} stars</option>
                ))}
              </select>
            </label>
            <label>
              Comment
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                placeholder="Share your experience…"
              />
            </label>
            <button type="submit" className="btn primary">Submit review</button>
          </form>
        </div>
      </div>
    </div>
  );
}
