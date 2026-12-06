"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import ProductCard from "@/components/products/ProductCard";
import type { Product, ProductListResponse } from "@/types/product";

export default function ProductList() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryString = searchParams.toString();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [totalPages, setTotalPages] = useState(0);

  const params = new URLSearchParams(queryString);
  const page = Math.max(1, Number(params.get("page")) || 1);
  const search = params.get("search") || "";
  const sort = params.get("sort") || "newest";

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    async function fetchProducts() {
      try {
        setLoading(true);
        setError("");

        const requestParams = new URLSearchParams(queryString);
        requestParams.set("page", String(page));
        requestParams.set("limit", "12");

        const response = await fetch(
          `/api/products?${requestParams.toString()}`,
        );

        if (!response.ok) {
          throw new Error("Failed to load products");
        }

        const data: ProductListResponse = await response.json();

        setProducts(data.products);
        setTotalPages(data.pagination.totalPages);
      } catch (error: unknown) {
        console.error("Product listing error:", error);

        setError(
          error instanceof Error ? error.message : "Something went wrong",
        );
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, [queryString, page]);

  function updateURL(updates: Record<string, string | null>) {
    const nextParams = new URLSearchParams(queryString);

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "") {
        nextParams.delete(key);
      } else {
        nextParams.set(key, value);
      }
    });

    const query = nextParams.toString();

    router.push(query ? `/products?${query}` : "/products");
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    updateURL({
      search: searchInput.trim() || null,
      page: null,
    });
  }

  function handleSort(value: string) {
    updateURL({
      sort: value === "newest" ? null : value,
      page: null,
    });
  }

  function clearSearch() {
    setSearchInput("");
    updateURL({
      search: null,
      page: null,
    });
  }

  function changePage(nextPage: number) {
    updateURL({
      page: nextPage === 1 ? null : String(nextPage),
    });
  }

  return (
    <section>
      <div className="mb-8 flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Products
          </h1>
          <p className="mt-2 text-gray-500">Explore our available products.</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <form
            onSubmit={handleSearch}
            className="flex w-full gap-2 sm:max-w-md"
          >
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search products..."
              className="min-w-0 flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
            />

            <button
              type="submit"
              className="rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-gray-700"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-2">
            <label
              htmlFor="product-sort"
              className="whitespace-nowrap text-sm font-medium text-gray-600"
            >
              Sort by:
            </label>

            <select
              id="product-sort"
              value={sort}
              onChange={(event) => handleSort(event.target.value)}
              className="rounded-xl border border-gray-300 bg-white px-3 py-3 text-sm text-gray-700 outline-none focus:border-gray-900"
            >
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="h-80 animate-pulse rounded-2xl bg-gray-100"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-medium text-red-700">{error}</p>
          <p className="mt-2 text-sm text-red-500">
            Please refresh the page and try again.
          </p>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-6 py-16 text-center">
          <div className="mb-4 text-5xl">🛍️</div>

          <h2 className="text-xl font-semibold text-gray-900">
            No products found
          </h2>

          <p className="mt-2 text-gray-500">
            Try changing your search or filters.
          </p>

          <button
            onClick={() => router.push("/products")}
            className="mt-5 rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white hover:bg-gray-700"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-gray-500">
              Showing {products.length} products
            </p>

            {search && (
              <button
                onClick={clearSearch}
                className="text-sm font-medium text-gray-700 underline underline-offset-4"
              >
                Clear search
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-4">
              <button
                disabled={page <= 1}
                onClick={() => changePage(page - 1)}
                className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>

              <button
                disabled={page >= totalPages}
                onClick={() => changePage(page + 1)}
                className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
