import { Product, StockStatus } from "../types";

export function StockBadge({ stock, status }: { stock: number; status: StockStatus }) {
  const labels: Record<StockStatus, string> = {
    IN_STOCK: "In Stock",
    LOW_STOCK: "Low Stock",
    OUT_OF_STOCK: "Out of Stock",
  };

  return (
    <span className={`stock-badge ${status.toLowerCase().replace(/_/g, "-")}`}>
      {labels[status] ?? status} ({stock})
    </span>
  );
}

export function StarRating({ rating }: { rating: number }) {
  return (
    <span className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= rating ? "star filled" : "star"}>
          ★
        </span>
      ))}
    </span>
  );
}

export function formatMoney(value: string | number) {
  return Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function truncate(text: string | null | undefined, max = 90) {
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max).trim()}…` : text;
}

export function orderStatusLabel(status: string) {
  const labels: Record<string, string> = {
    PENDING: "Pending",
    CONFIRMED: "Confirmed",
    SHIPPED: "Shipped",
    DELIVERED: "Delivered",
    CANCELLED: "Cancelled",
  };
  return labels[status] ?? status;
}

export function formatOrderDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function productToCartItem(product: Product, quantity = 1) {
  return {
    productId: product.id,
    name: product.name,
    price: Number(product.price),
    quantity,
    stock: product.stock,
  };
}
