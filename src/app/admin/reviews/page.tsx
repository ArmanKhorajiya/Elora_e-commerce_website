"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

interface ReviewUser {
  name?: string;
  email?: string;
}

interface ReviewProduct {
  _id?: string;
  name?: string;
  images?: string[];
  price?: number;
}

interface Review {
  _id: string;
  user: ReviewUser | string | null;
  product: ReviewProduct | string | null;
  order?: string | { _id: string };
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

type ViewMode = "reviews" | "products";

const cardClass =
  "rounded-xl border border-[#C5A880]/20 bg-[#101A30] shadow-[0_8px_28px_rgba(0,0,0,0.16)]";

function getCustomer(user: Review["user"]) {
  if (!user) return "Unknown customer";
  if (typeof user === "string") return user;
  return user.name || user.email || "Customer";
}

function getEmail(user: Review["user"]) {
  if (!user || typeof user === "string") return "";
  return user.email || "";
}

function getProductName(product: Review["product"]) {
  if (!product) return "Deleted product";
  if (typeof product === "string") return product;
  return product.name || "Unnamed product";
}

function getProductId(product: Review["product"]) {
  if (!product || typeof product === "string") return null;
  return product._id || null;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}

function StarRating({ rating }: { rating: number }) {
  const safeRating = Math.max(0, Math.min(5, rating));

  return (
    <span className="whitespace-nowrap text-sm tracking-wider text-[#C5A880]">
      {"★".repeat(safeRating)}
      <span className="text-[#FBF9F4]/20">{"★".repeat(5 - safeRating)}</span>
      <span className="ml-2 text-xs tracking-normal text-[#FBF9F4]/65">
        {rating.toFixed(1)}/5
      </span>
    </span>
  );
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [view, setView] = useState<ViewMode>("reviews");
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [dateSort, setDateSort] = useState("newest");

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await fetch("/api/admin/reviews", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load reviews");
      }

      setReviews(data.reviews || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchReviews();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [fetchReviews]);

  async function deleteReview(reviewId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this review? This action cannot be undone.",
    );

    if (!confirmed) return;

    try {
      setDeletingId(reviewId);
      setError("");
      setMessage("");

      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete review");
      }

      setReviews((current) =>
        current.filter((review) => review._id !== reviewId),
      );

      setMessage(
        "Review deleted successfully. Product rating has been updated.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setDeletingId(null);
    }
  }

  const productGroups = useMemo(() => {
    const groups = new Map<
      string,
      { product: ReviewProduct; reviews: Review[] }
    >();

    reviews.forEach((review) => {
      const productId = getProductId(review.product);

      if (!productId || !review.product || typeof review.product === "string") {
        return;
      }

      const existing = groups.get(productId);

      if (existing) {
        existing.reviews.push(review);
      } else {
        groups.set(productId, {
          product: review.product,
          reviews: [review],
        });
      }
    });

    return Array.from(groups.entries()).map(([id, group]) => {
      const total = group.reviews.reduce(
        (sum, review) => sum + review.rating,
        0,
      );

      const latestReview = Math.max(
        ...group.reviews.map((review) => new Date(review.createdAt).getTime()),
      );

      return {
        id,
        product: group.product,
        reviews: group.reviews,
        averageRating: total / group.reviews.length,
        totalReviews: group.reviews.length,
        latestReview,
      };
    });
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const query = search.trim().toLowerCase();

    return reviews
      .filter((review) => {
        const matchesSearch =
          !query ||
          getProductName(review.product).toLowerCase().includes(query) ||
          getCustomer(review.user).toLowerCase().includes(query) ||
          getEmail(review.user).toLowerCase().includes(query);

        const matchesRating =
          ratingFilter === "all" || review.rating === Number(ratingFilter);

        return matchesSearch && matchesRating;
      })
      .sort((a, b) => {
        const difference =
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

        return dateSort === "newest" ? -difference : difference;
      });
  }, [reviews, search, ratingFilter, dateSort]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return productGroups
      .filter((group) => {
        const matchesSearch = group.product.name?.toLowerCase().includes(query);

        const matchesRating =
          ratingFilter === "all" || group.averageRating >= Number(ratingFilter);

        return (!query || matchesSearch) && matchesRating;
      })
      .sort((a, b) =>
        dateSort === "newest"
          ? b.latestReview - a.latestReview
          : a.latestReview - b.latestReview,
      );
  }, [productGroups, search, ratingFilter, dateSort]);

  return (
    <main className="min-h-screen bg-[#0A1124] px-4 py-8 text-[#FBF9F4] sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 rounded-2xl border border-[#C5A880]/25 bg-linear-to-br from-[#17243D] via-[#101A30] to-[#0D1629] p-6 sm:p-8">
          <p className="mb-3 text-[10px] font-semibold tracking-[0.3em] text-[#C5A880] uppercase">
            ELORA · Administration
          </p>

          <h1 className="text-2xl font-semibold sm:text-3xl">
            Review Management
          </h1>

          <p className="mt-2 text-sm text-[#FBF9F4]/60">
            Manage customer feedback and product ratings.
          </p>

          <div className="mt-5 h-px w-20 bg-[#C5A880]/70" />
        </header>

        <section className={`${cardClass} mb-6 p-4 sm:p-5`}>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs text-[#FBF9F4]/45">Review Management</p>
              <p className="mt-1 text-sm text-[#FBF9F4]/75">
                {reviews.length} customer reviews across {productGroups.length}{" "}
                products
              </p>
            </div>

            <button
              type="button"
              onClick={fetchReviews}
              disabled={loading || deletingId !== null}
              className="rounded-lg border border-[#C5A880]/50 px-4 py-2.5 text-sm font-semibold text-[#C5A880] transition hover:bg-[#C5A880] hover:text-[#0A1124] disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh Reviews"}
            </button>
          </div>
        </section>

        <section className={`${cardClass} mb-6 p-4 sm:p-5`}>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setView("reviews")}
              className={`rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
                view === "reviews"
                  ? "border-[#C5A880] bg-[#C5A880] text-[#0A1124]"
                  : "border-[#C5A880]/30 text-[#C5A880] hover:bg-[#C5A880]/10"
              }`}
            >
              All Reviews
            </button>

            <button
              type="button"
              onClick={() => setView("products")}
              className={`rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
                view === "products"
                  ? "border-[#C5A880] bg-[#C5A880] text-[#0A1124]"
                  : "border-[#C5A880]/30 text-[#C5A880] hover:bg-[#C5A880]/10"
              }`}
            >
              Product&apos;s Reviews
            </button>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="review-search"
                className="mb-2 block text-sm font-medium text-[#FBF9F4]/80"
              >
                {view === "reviews" ? "Search Reviews" : "Search Products"}
              </label>

              <input
                id="review-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={
                  view === "reviews"
                    ? "Product, customer name or email..."
                    : "Search product name..."
                }
                className="w-full rounded-lg border border-[#C5A880]/25 bg-[#0A1124] px-4 py-3 text-sm text-[#FBF9F4] outline-none placeholder:text-[#FBF9F4]/30 focus:border-[#C5A880]"
              />
            </div>

            <div>
              <label
                htmlFor="review-rating"
                className="mb-2 block text-sm font-medium text-[#FBF9F4]/80"
              >
                {view === "reviews" ? "Rating" : "Minimum Average Rating"}
              </label>

              <select
                id="review-rating"
                value={ratingFilter}
                onChange={(event) => setRatingFilter(event.target.value)}
                className="w-full rounded-lg border border-[#C5A880]/25 bg-[#0A1124] px-4 py-3 text-sm text-[#FBF9F4] outline-none focus:border-[#C5A880]"
              >
                <option value="all">All Ratings</option>
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="2">2 Stars</option>
                <option value="1">1 Star</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="review-date-sort"
                className="mb-2 block text-sm font-medium text-[#FBF9F4]/80"
              >
                Date
              </label>

              <select
                id="review-date-sort"
                value={dateSort}
                onChange={(event) => setDateSort(event.target.value)}
                className="w-full rounded-lg border border-[#C5A880]/25 bg-[#0A1124] px-4 py-3 text-sm text-[#FBF9F4] outline-none focus:border-[#C5A880]"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-400/25 bg-rose-400/10 p-4 text-sm text-rose-300">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-6 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-4 text-sm text-emerald-300">
            {message}
          </div>
        )}

        <section className="overflow-hidden rounded-xl border border-[#C5A880]/20 bg-[#101A30]">
          <div className="border-b border-[#C5A880]/15 p-5">
            <h2 className="font-semibold">
              {view === "reviews"
                ? "All Customer Reviews"
                : "Products with Reviews"}
            </h2>
            <p className="mt-1 text-xs text-[#FBF9F4]/45">
              {view === "reviews"
                ? "Search, filter, and manage individual customer reviews."
                : "Select a product to view and manage its customer reviews."}
            </p>
          </div>

          {loading ? (
            <p className="p-10 text-center text-sm text-[#FBF9F4]/50">
              Loading reviews...
            </p>
          ) : view === "reviews" ? (
            filteredReviews.length === 0 ? (
              <p className="p-10 text-center text-sm text-[#FBF9F4]/50">
                No reviews found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-250 text-left text-sm">
                  <thead className="border-b border-[#C5A880]/15 bg-[#17243D] text-[#C5A880]">
                    <tr>
                      <th className="px-5 py-4 text-xs">PRODUCT</th>
                      <th className="px-5 py-4 text-xs">CUSTOMER</th>
                      <th className="px-5 py-4 text-xs">RATING</th>
                      <th className="px-5 py-4 text-xs">REVIEW</th>
                      <th className="px-5 py-4 text-xs">DATE</th>
                      <th className="px-5 py-4 text-xs">PURCHASE</th>
                      <th className="px-5 py-4 text-xs">ACTION</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#C5A880]/10">
                    {filteredReviews.map((review) => (
                      <tr
                        key={review._id}
                        className="align-top hover:bg-[#17243D]/50"
                      >
                        <td className="px-5 py-5 font-medium text-[#FBF9F4]/90">
                          {getProductName(review.product)}
                        </td>

                        <td className="px-5 py-5 text-[#FBF9F4]/75">
                          {getCustomer(review.user)}
                          {getEmail(review.user) && (
                            <p className="mt-1 text-xs text-[#FBF9F4]/40">
                              {getEmail(review.user)}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-5">
                          <StarRating rating={review.rating} />
                        </td>

                        <td className="max-w-sm px-5 py-5 text-[#FBF9F4]/65">
                          <p className="whitespace-pre-wrap wrap-break-word">
                            {review.comment}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-5 py-5 text-[#FBF9F4]/55">
                          {formatDate(review.createdAt)}
                        </td>

                        <td className="px-5 py-5">
                          {review.isVerifiedPurchase ? (
                            <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-xs text-emerald-300">
                              Verified
                            </span>
                          ) : (
                            <span className="text-xs text-[#FBF9F4]/35">
                              Not verified
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-5">
                          <button
                            type="button"
                            onClick={() => deleteReview(review._id)}
                            disabled={deletingId !== null}
                            className="whitespace-nowrap rounded-lg border border-rose-400/35 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-400 hover:text-[#0A1124] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {deletingId === review._id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : filteredProducts.length === 0 ? (
            <p className="p-10 text-center text-sm text-[#FBF9F4]/50">
              No products with reviews found.
            </p>
          ) : (
            <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((group) => (
                <article
                  key={group.id}
                  className="overflow-hidden rounded-xl border border-[#C5A880]/15 bg-[#0D1629] transition hover:border-[#C5A880]/40"
                >
                  <div className="flex h-52 items-center justify-center bg-[#17243D] p-4">
                    {group.product.images?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={group.product.images[0]}
                        alt={group.product.name || "Product"}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="text-sm text-[#FBF9F4]/35">
                        No product image
                      </span>
                    )}
                  </div>

                  <div className="p-5">
                    <h3 className="line-clamp-2 min-h-12 font-semibold text-[#FBF9F4]/90">
                      {group.product.name || "Unnamed product"}
                    </h3>

                    <div className="mt-3">
                      <StarRating rating={group.averageRating} />
                    </div>

                    <p className="mt-2 text-sm text-[#FBF9F4]/50">
                      {group.totalReviews}{" "}
                      {group.totalReviews === 1 ? "review" : "reviews"}
                    </p>

                    <p className="mt-1 text-xs text-[#FBF9F4]/35">
                      Latest review:{" "}
                      {formatDate(new Date(group.latestReview).toISOString())}
                    </p>

                    <Link
                      href={`/admin/reviews/${group.id}`}
                      className="mt-5 block rounded-lg border border-[#C5A880]/50 px-4 py-2.5 text-center text-sm font-semibold text-[#C5A880] transition hover:bg-[#C5A880] hover:text-[#0A1124]"
                    >
                      View Reviews
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
