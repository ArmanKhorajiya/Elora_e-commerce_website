"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

interface ProductFiltersProps {
  categories: string[];
  subCategories: string[];
  brands: string[];
  minProductPrice: number;
  maxProductPrice: number;
}

export default function ProductFilters({
  categories,
  subCategories,
  brands,
  minProductPrice,
  maxProductPrice,
}: ProductFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");

  useEffect(() => {
    setMinPrice(searchParams.get("minPrice") || "");
    setMaxPrice(searchParams.get("maxPrice") || "");
  }, [searchParams]);

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());

    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }

    params.delete("page");

    // Changing filters from a product detail page opens the listing.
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

  return (
    <aside className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Filters</h2>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="space-y-6">
        <div>
          <label
            htmlFor="filter-category"
            className="mb-2 block text-sm font-semibold text-gray-800"
          >
            Category
          </label>

          <select
            id="filter-category"
            value={searchParams.get("category") || ""}
            onChange={(event) => updateFilter("category", event.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-subcategory"
            className="mb-2 block text-sm font-semibold text-gray-800"
          >
            Subcategory
          </label>

          <select
            id="filter-subcategory"
            value={searchParams.get("subCategory") || ""}
            onChange={(event) =>
              updateFilter("subCategory", event.target.value)
            }
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All subcategories</option>
            {subCategories.map((subCategory) => (
              <option key={subCategory} value={subCategory}>
                {subCategory}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-brand"
            className="mb-2 block text-sm font-semibold text-gray-800"
          >
            Brand
          </label>

          <select
            id="filter-brand"
            value={searchParams.get("brand") || ""}
            onChange={(event) => updateFilter("brand", event.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All brands</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-gray-800">
            Price Range
          </h3>

          <div className="mb-3 grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="filter-min-price"
                className="mb-1 block text-xs text-gray-500"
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
                className="w-full min-w-0 rounded-lg border border-gray-300 px-2 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="filter-max-price"
                className="mb-1 block text-xs text-gray-500"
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
                className="w-full min-w-0 rounded-lg border border-gray-300 px-2 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={applyPriceFilter}
            className="w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-700"
          >
            Apply Price
          </button>
        </div>
      </div>
    </aside>
  );
}
