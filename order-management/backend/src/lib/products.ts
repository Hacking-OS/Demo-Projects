export function withStockStatus<T extends { stock: number }>(product: T) {
  return {
    ...product,
    inStock: product.stock > 0,
    stockStatus:
      product.stock === 0
        ? ("OUT_OF_STOCK" as const)
        : product.stock <= 5
          ? ("LOW_STOCK" as const)
          : ("IN_STOCK" as const),
  };
}
