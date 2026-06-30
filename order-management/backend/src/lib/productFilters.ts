import { Prisma } from "@prisma/client";

export interface ProductFilters {
  categoryId?: number;
  subCategoryId?: number;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
}

export function parseProductFilters(query: Record<string, unknown>): ProductFilters {
  const categoryId = query.categoryId ? parseInt(String(query.categoryId), 10) : undefined;
  const subCategoryId = query.subCategoryId
    ? parseInt(String(query.subCategoryId), 10)
    : undefined;
  const minPrice = query.minPrice != null ? parseFloat(String(query.minPrice)) : undefined;
  const maxPrice = query.maxPrice != null ? parseFloat(String(query.maxPrice)) : undefined;
  const search = query.search ? String(query.search).trim() : undefined;

  return {
    categoryId: categoryId && !isNaN(categoryId) ? categoryId : undefined,
    subCategoryId: subCategoryId && !isNaN(subCategoryId) ? subCategoryId : undefined,
    minPrice: minPrice != null && !isNaN(minPrice) ? minPrice : undefined,
    maxPrice: maxPrice != null && !isNaN(maxPrice) ? maxPrice : undefined,
    search: search || undefined,
  };
}

export function buildProductWhere(filters: ProductFilters): Prisma.ProductWhereInput {
  const conditions: Prisma.ProductWhereInput[] = [];

  if (filters.categoryId) {
    conditions.push({ categoryId: filters.categoryId });
  }

  if (filters.subCategoryId) {
    conditions.push({ subCategoryId: filters.subCategoryId });
  }

  if (filters.minPrice != null || filters.maxPrice != null) {
    conditions.push({
      price: {
        ...(filters.minPrice != null ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice != null ? { lte: filters.maxPrice } : {}),
      },
    });
  }

  if (filters.search) {
    conditions.push({
      OR: [
        { name: { contains: filters.search } },
        { description: { contains: filters.search } },
      ],
    });
  }

  return conditions.length ? { AND: conditions } : {};
}

export const productInclude = {
  category: { select: { id: true, name: true } },
  subCategory: { select: { id: true, name: true } },
  reviews: { select: { rating: true } },
};
