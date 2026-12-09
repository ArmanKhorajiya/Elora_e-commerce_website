"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import ProductCard from "@/components/products/ProductCard";
import type { Product, ProductListResponse } from "@/types/product";

const PRODUCTS_PER_PAGE = 6;

export default function ProductList() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryString = searchParams.toString();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [loadMoreError, setLoadMoreError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [totalPages, setTotalPages] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);

  const appendRequest = useRef(false);
  const searchSectionRef = useRef<HTMLDivElement>(null);

  const params = new URLSearchParams(queryString);
  const page = Math.max(1, Number(params.get("page")) || 1);
  const search = params.get("search") || "";
  const sort = params.get("sort") || "newest";

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchInput(search);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    async function fetchProducts() {
      const shouldAppend = appendRequest.current;

      try {
        if (shouldAppend) {
          setLoadingMore(true);
          setLoadMoreError("");
        } else {
          setLoading(true);
          setError("");
        }

        const requestParams = new URLSearchParams(queryString);
        requestParams.set("page", String(page));
        requestParams.set("limit", String(PRODUCTS_PER_PAGE));

        const response = await fetch(
          `/api/products?${requestParams.toString()}`,
        );

        if (!response.ok) {
          throw new Error("Failed to load products");
        }

        const data: ProductListResponse = await response.json();

        if (shouldAppend) {
          setProducts((currentProducts) => [
            ...currentProducts,
            ...data.products,
          ]);
        } else {
          setProducts(data.products);
        }

        setTotalPages(data.pagination.totalPages);
        setTotalProducts(data.pagination.total);
      } catch (error: unknown) {
        console.error("Product listing error:", error);

        const message =
          error instanceof Error ? error.message : "Something went wrong";

        if (shouldAppend) {
          setLoadMoreError(message);
        } else {
          setError(message);
        }
      } finally {
        if (shouldAppend) {
          appendRequest.current = false;
          setLoadingMore(false);
        } else {
          setLoading(false);
        }
      }
    }

    fetchProducts();
  }, [queryString, page]);

  function updateURL(updates: Record<string, string | null>, append = false) {
    if (!append) {
      appendRequest.current = false;
    }

    const nextParams = new URLSearchParams(queryString);

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "") {
        nextParams.delete(key);
      } else {
        nextParams.set(key, value);
      }
    });

    const query = nextParams.toString();

    // Keep the current scroll position during client-side navigation.
    router.push(query ? `/products?${query}` : "/products", {
      scroll: false,
    });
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

  function handleViewMore() {
    if (loadingMore || page >= totalPages) {
      return;
    }

    appendRequest.current = true;

    updateURL(
      {
        page: String(page + 1),
      },
      true,
    );
  }

  function handleSearchFocus() {
    searchSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  return (
    <section className="space-y-8">
      {/* Products Hero */}
      <div className="relative isolate overflow-hidden rounded-3xl bg-[#0A1124] px-6 py-10 shadow-xl sm:px-10 sm:py-14 lg:px-14">
        <div
          aria-hidden="true"
          className="absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full border border-[#C5A880]/20"
        />
        <div
          aria-hidden="true"
          className="absolute -right-8 -top-20 -z-10 h-60 w-60 rounded-full border border-[#C5A880]/20"
        />

        <div className="relative max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#C5A880] sm:text-sm">
            ELORA COLLECTION
          </p>

          <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-[#FBF9F4] sm:text-4xl lg:text-5xl">
            Find what
            <span className="block font-normal italic text-[#C5A880]">
              you love.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-7 text-[#D5D9E2] sm:text-base">
            Explore our thoughtfully selected collection and discover products
            that make everyday living better.
          </p>

          <div className="mt-7 flex items-center gap-3">
            <span className="h-px w-12 bg-[#C5A880]" />
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-[#C5A880]">
              Discover your next favourite
            </span>
          </div>
        </div>
      </div>

      {/* Search and Sorting */}
      <div
        ref={searchSectionRef}
        className="scroll-mt-4 rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm sm:p-6"
      >
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C5A880]">
            Browse collection
          </p>

          <h2 className="mt-2 text-xl font-semibold text-foreground">
            Explore Products
          </h2>

          <p className="mt-1 text-sm text-(--muted)">
            Search and sort to find exactly what you need.
          </p>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <form
            onSubmit={handleSearch}
            className="flex w-full gap-2 lg:max-w-xl"
          >
            <div className="relative min-w-0 flex-1">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-(--muted)"
              >
                ⌕
              </span>

              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                onFocus={handleSearchFocus}
                placeholder="Search products..."
                aria-label="Search products"
                className="w-full rounded-xl border border-(--border) bg-background py-3 pl-11 pr-4 text-sm text-foreground outline-none transition placeholder:text-(--muted) focus:border-[#C5A880] focus:ring-2 focus:ring-[#C5A880]/20"
              />
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#0A1124] px-5 py-3 text-sm font-semibold text-[#FBF9F4] transition hover:bg-[#17243A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A880]"
            >
              Search
            </button>
          </form>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label
              htmlFor="product-sort"
              className="text-xs font-semibold uppercase tracking-wider text-(--muted)"
            >
              Sort products
            </label>

            <select
              id="product-sort"
              value={sort}
              onChange={(event) => handleSort(event.target.value)}
              className="min-w-48 rounded-xl border border-(--border) bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-[#C5A880] focus:ring-2 focus:ring-[#C5A880]/20"
            >
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Product Results */}
      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C5A880]">
              Our selection
            </p>

            <h2 className="mt-1 text-xl font-semibold text-foreground">
              {search ? "Search Results" : "All Products"}
            </h2>
          </div>

          {search && !loading && !error && (
            <button
              onClick={clearSearch}
              className="rounded-lg border border-(--border) px-4 py-2 text-sm font-medium text-foreground transition hover:border-[#C5A880] hover:text-[#C5A880]"
            >
              Clear search ✕
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: PRODUCTS_PER_PAGE }).map((_, index) => (
              <div
                key={index}
                className="h-80 animate-pulse rounded-2xl border border-(--border) bg-(--surface-muted)"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-300 bg-red-50 p-8 text-center">
            <div className="mb-3 text-3xl">!</div>

            <h2 className="font-semibold text-red-800">
              Unable to load products
            </h2>

            <p className="mt-2 text-sm text-red-700">{error}</p>

            <p className="mt-2 text-sm text-red-600">
              Please refresh the page and try again.
            </p>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-(--border) bg-(--surface) px-6 py-20 text-center">
            <div className="mb-5 text-5xl">🛍️</div>

            <h2 className="text-xl font-semibold text-foreground">
              No products found
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-(--muted)">
              We couldn&apos;t find any products matching your search. Try
              another product name or explore the full collection.
            </p>

            <button
              onClick={() => router.push("/products", { scroll: false })}
              className="mt-6 rounded-xl bg-[#0A1124] px-6 py-3 text-sm font-semibold text-[#FBF9F4] transition hover:bg-[#17243A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A880]"
            >
              View all products
            </button>
          </div>
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-(--muted)">
                Showing{" "}
                <span className="font-semibold text-foreground">
                  {products.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-foreground">
                  {totalProducts}
                </span>{" "}
                products
              </p>

              <span className="text-xs uppercase tracking-wider text-(--muted)">
                Page {page} of {totalPages}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>

            {/* View More */}
            {page < totalPages && (
              <div className="mt-10 flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={handleViewMore}
                  disabled={loadingMore}
                  className="inline-flex min-w-44 items-center justify-center gap-3 rounded-xl border border-[#C5A880] bg-(--surface) px-7 py-3.5 text-sm font-semibold text-foreground transition hover:bg-[#C5A880] hover:text-[#0A1124] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loadingMore ? "Loading..." : "View More"}
                  {!loadingMore && <span aria-hidden="true">↓</span>}
                </button>

                {loadMoreError && (
                  <div className="text-center">
                    <p className="text-sm text-red-600">{loadMoreError}</p>
                    <button
                      type="button"
                      onClick={handleViewMore}
                      className="mt-2 text-sm font-semibold text-foreground underline underline-offset-4"
                    >
                      Try again
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4 border-t border-(--border) pt-8">
                <button
                  disabled={page <= 1}
                  onClick={() => changePage(page - 1)}
                  className="rounded-xl border border-(--border) bg-(--surface) px-5 py-3 text-sm font-medium text-foreground transition hover:border-[#C5A880] hover:text-[#C5A880] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← Previous
                </button>

                <span className="rounded-xl bg-(--surface-muted) px-5 py-3 text-sm font-medium text-foreground">
                  {page} / {totalPages}
                </span>

                <button
                  disabled={page >= totalPages}
                  onClick={() => changePage(page + 1)}
                  className="rounded-xl border border-(--border) bg-(--surface) px-5 py-3 text-sm font-medium text-foreground transition hover:border-[#C5A880] hover:text-[#C5A880] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
