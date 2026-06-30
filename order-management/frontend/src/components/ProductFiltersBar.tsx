import { Category, ProductFilters } from "../types";

interface Props {
  categories: Category[];
  filters: ProductFilters;
  onChange: (filters: ProductFilters) => void;
  onReset: () => void;
}

export function ProductFiltersBar({ categories, filters, onChange, onReset }: Props) {
  const selectedCategory = categories.find((c) => c.id === filters.categoryId);
  const subcategories = selectedCategory?.subcategories ?? [];

  const update = (patch: Partial<ProductFilters>) => {
    onChange({ ...filters, ...patch });
  };

  const hasActiveFilters =
    !!filters.search ||
    !!filters.categoryId ||
    !!filters.subCategoryId ||
    filters.minPrice != null ||
    filters.maxPrice != null;

  return (
    <div className="card filters-bar">
      <div className="filters-header">
        <p className="filters-title">Filter products</p>
        {hasActiveFilters && (
          <button type="button" className="btn-link" onClick={onReset}>
            Clear all
          </button>
        )}
      </div>

      <div className="filters-row">
        <label className="filter-field filter-search">
          <span>Search</span>
          <input
            type="search"
            placeholder="Product name..."
            value={filters.search ?? ""}
            onChange={(e) => update({ search: e.target.value || undefined })}
          />
        </label>

        <label className="filter-field">
          <span>Category</span>
          <select
            value={filters.categoryId ?? ""}
            onChange={(e) => {
              const categoryId = e.target.value ? Number(e.target.value) : undefined;
              update({ categoryId, subCategoryId: undefined });
            }}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>

        <label className="filter-field">
          <span>Subcategory</span>
          <select
            value={filters.subCategoryId ?? ""}
            onChange={(e) =>
              update({ subCategoryId: e.target.value ? Number(e.target.value) : undefined })
            }
            disabled={!filters.categoryId}
          >
            <option value="">All subcategories</option>
            {subcategories.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>

        <label className="filter-field filter-price">
          <span>Min price ($)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={filters.minPrice ?? ""}
            onChange={(e) =>
              update({ minPrice: e.target.value ? Number(e.target.value) : undefined })
            }
          />
        </label>

        <label className="filter-field filter-price">
          <span>Max price ($)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Any"
            value={filters.maxPrice ?? ""}
            onChange={(e) =>
              update({ maxPrice: e.target.value ? Number(e.target.value) : undefined })
            }
          />
        </label>

        <div className="filter-field filter-reset">
          <span>&nbsp;</span>
          <button type="button" className="btn outline" onClick={onReset}>
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}

export const emptyFilters: ProductFilters = {};
