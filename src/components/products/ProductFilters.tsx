"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

interface ProductFiltersProps {
  categories: string[];
  categorySubCategories: Record<string, string[]>;
  brands: string[];
  minProductPrice: number;
  maxProductPrice: number;
}

export default function ProductFilters({
  categories,
  categorySubCategories,
  brands,
  minProductPrice,
  maxProductPrice,
}: ProductFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");

  const selectedCategory = searchParams.get("category") || "";

  const availableSubCategories = selectedCategory
    ? categorySubCategories[selectedCategory] || []
    : [];

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMinPrice(searchParams.get("minPrice") || "");
      setMaxPrice(searchParams.get("maxPrice") || "");
    }, 0);

    return () => window.clearTimeout(timer);
  }, [searchParams]);

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());

    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }

    // A subcategory belongs to its selected category.
    // Reset it whenever the category changes.
    if (key === "category") {
      params.delete("subCategory");
    }

    params.delete("page");

    const destination = pathname === "/products" ? pathname : "/products";
    const query = params.toString();

    router.push(query ? `${destination}?${query}` : destination);
  }

  function applyPriceFilter() {
    const min = minPrice.trim();
    const max = maxPrice.trim();

    if (
      (min && (!Number.isFinite(Number(min)) || Number(min) < 0)) ||
      (max && (!Number.isFinite(Number(max)) || Number(max) < 0)) ||
      (min && max && Number(min) > Number(max))
    ) {
      return;
    }

    const params = new URLSearchParams(searchParams.toString());

    if (min) params.set("minPrice", min);
    else params.delete("minPrice");

    if (max) params.set("maxPrice", max);
    else params.delete("maxPrice");

    params.delete("page");

    const query = params.toString();
    router.push(query ? `/products?${query}` : "/products");
  }

  function clearFilters() {
    const params = new URLSearchParams();

    const search = searchParams.get("search");
    const sort = searchParams.get("sort");

    if (search) params.set("search", search);
    if (sort) params.set("sort", sort);

    const query = params.toString();
    router.push(query ? `/products?${query}` : "/products");
  }

  const hasFilters = [
    "category",
    "subCategory",
    "brand",
    "minPrice",
    "maxPrice",
  ].some((key) => searchParams.has(key));

  const inputClass =
    "w-full rounded-xl border border-(--border) bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-[#C5A880] focus:ring-2 focus:ring-[#C5A880]/20";

  return (
    <aside className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Filters</h2>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-semibold text-[#C5A880] transition hover:opacity-75"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="space-y-6">
        {/* Category */}
        <div>
          <label
            htmlFor="filter-category"
            className="mb-2 block text-sm font-semibold text-foreground"
          >
            Category
          </label>

          <select
            id="filter-category"
            value={selectedCategory}
            onChange={(event) => updateFilter("category", event.target.value)}
            className={inputClass}
          >
            <option value="">All categories</option>

            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        {/* Show only the selected category's subcategories */}
        {selectedCategory && availableSubCategories.length > 0 && (
          <div>
            <label
              htmlFor="filter-subcategory"
              className="mb-2 block text-sm font-semibold text-foreground"
            >
              Subcategory
            </label>

            <select
              id="filter-subcategory"
              value={searchParams.get("subCategory") || ""}
              onChange={(event) =>
                updateFilter("subCategory", event.target.value)
              }
              className={inputClass}
            >
              <option value="">All subcategories</option>

              {availableSubCategories.map((subCategory) => (
                <option key={subCategory} value={subCategory}>
                  {subCategory}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Brand */}
        <div>
          <label
            htmlFor="filter-brand"
            className="mb-2 block text-sm font-semibold text-foreground"
          >
            Brand
          </label>

          <select
            id="filter-brand"
            value={searchParams.get("brand") || ""}
            onChange={(event) => updateFilter("brand", event.target.value)}
            className={inputClass}
          >
            <option value="">All brands</option>

            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>
        </div>

        {/* Price Range */}
        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground">
            Price Range
          </h3>

          <div className="mb-3 grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="filter-min-price"
                className="mb-1 block text-xs text-(--muted)"
              >
                Minimum (₹)
              </label>

              <input
                id="filter-min-price"
                type="number"
                min="0"
                value={minPrice}
                onChange={(event) => setMinPrice(event.target.value)}
                placeholder={String(minProductPrice)}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="filter-max-price"
                className="mb-1 block text-xs text-(--muted)"
              >
                Maximum (₹)
              </label>

              <input
                id="filter-max-price"
                type="number"
                min="0"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
                placeholder={String(maxProductPrice)}
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={applyPriceFilter}
            className="w-full rounded-xl bg-[#0A1124] px-4 py-3 text-sm font-semibold text-[#FBF9F4] transition hover:bg-[#17243A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A880]"
          >
            Apply Price
          </button>
        </div>
      </div>
    </aside>
  );
}
