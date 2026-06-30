import { withStockStatus } from "./products";

export function mapProductList<
  T extends { reviews: { rating: number }[]; stock: number },
>(products: T[]) {
  return products.map((p) => {
    const avgRating =
      p.reviews.length > 0
        ? p.reviews.reduce((sum, r) => sum + r.rating, 0) / p.reviews.length
        : null;
    const { reviews, ...rest } = p;
    const base = withStockStatus(rest);
    return {
      ...base,
      reviewCount: reviews.length,
      averageRating: avgRating ? Math.round(avgRating * 10) / 10 : null,
    };
  });
}
