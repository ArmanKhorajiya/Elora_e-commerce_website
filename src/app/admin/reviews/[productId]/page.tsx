"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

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
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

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

export default function AdminProductReviewsPage() {
  const params = useParams<{ productId: string }>();
  const productId = params.productId;

  const [reviews, setReviews] = useState<Review[]>([]);
  const [product, setProduct] = useState<ReviewProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/reviews", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load reviews");
      }

      const allReviews: Review[] = data.reviews || [];

      const productReviews = allReviews.filter((review) => {
        if (!review.product || typeof review.product === "string") {
          return false;
        }

        return review.product._id === productId;
      });

      if (productReviews.length > 0) {
        const firstProduct = productReviews[0].product;

        if (firstProduct && typeof firstProduct !== "string") {
          setProduct(firstProduct);
        }
      } else {
        setError("No reviews found for this product.");
      }

      setReviews(productReviews);

      if (productReviews.length === 0 && !product) {
        setError("No reviews found for this product.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [productId]);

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

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 0;

    return (
      reviews.reduce((total, review) => total + review.rating, 0) /
      reviews.length
    );
  }, [reviews]);

  return (
    <main className="min-h-screen bg-[#0A1124] px-4 py-8 text-[#FBF9F4] sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 rounded-2xl border border-[#C5A880]/25 bg-linear-to-br from-[#17243D] via-[#101A30] to-[#0D1629] p-6 sm:p-8">
          <p className="mb-3 text-[10px] font-semibold tracking-[0.3em] text-[#C5A880] uppercase">
            ELORA · Administration
          </p>

          <h1 className="text-2xl font-semibold sm:text-3xl">
            Product Reviews
          </h1>

          <p className="mt-2 text-sm text-[#FBF9F4]/60">
            View and manage customer feedback for this product.
          </p>

          <div className="mt-5 h-px w-20 bg-[#C5A880]/70" />
        </header>

        <Link
          href="/admin/reviews"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#C5A880] transition hover:text-[#FBF9F4]"
        >
          <span aria-hidden="true">←</span>
          Back to Review Management
        </Link>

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

        {loading ? (
          <div
            className={`${cardClass} p-10 text-center text-sm text-[#FBF9F4]/50`}
          >
            Loading product reviews...
          </div>
        ) : (
          <>
            {product && (
              <section className={`${cardClass} mb-6 overflow-hidden`}>
                <div className="grid gap-6 p-5 sm:grid-cols-[220px_1fr] sm:p-7">
                  <div className="flex h-52 items-center justify-center rounded-lg bg-[#17243D] p-4">
                    {product.images?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.images[0]}
                        alt={product.name || "Product"}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="text-sm text-[#FBF9F4]/35">
                        No product image
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col justify-center">
                    <p className="text-xs font-semibold tracking-[0.2em] text-[#C5A880] uppercase">
                      Product Overview
                    </p>

                    <h2 className="mt-3 text-xl font-semibold sm:text-2xl">
                      {product.name || "Unnamed product"}
                    </h2>

                    <div className="mt-4">
                      <StarRating rating={averageRating} />
                    </div>

                    <p className="mt-3 text-sm text-[#FBF9F4]/55">
                      Based on {reviews.length}{" "}
                      {reviews.length === 1
                        ? "customer review"
                        : "customer reviews"}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-3">
                      <div className="rounded-lg border border-[#C5A880]/15 bg-[#0A1124] px-4 py-3">
                        <p className="text-xs text-[#FBF9F4]/45">
                          Average Rating
                        </p>
                        <p className="mt-1 text-xl font-semibold text-[#C5A880]">
                          {averageRating.toFixed(1)} / 5
                        </p>
                      </div>

                      <div className="rounded-lg border border-[#C5A880]/15 bg-[#0A1124] px-4 py-3">
                        <p className="text-xs text-[#FBF9F4]/45">
                          Total Reviews
                        </p>
                        <p className="mt-1 text-xl font-semibold text-[#C5A880]">
                          {reviews.length}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <section className="overflow-hidden rounded-xl border border-[#C5A880]/20 bg-[#101A30]">
              <div className="border-b border-[#C5A880]/15 p-5">
                <h2 className="font-semibold">Customer Reviews</h2>
                <p className="mt-1 text-xs text-[#FBF9F4]/45">
                  Individual feedback submitted for this product.
                </p>
              </div>

              {reviews.length === 0 ? (
                <p className="p-10 text-center text-sm text-[#FBF9F4]/50">
                  No reviews are currently available for this product.
                </p>
              ) : (
                <div className="divide-y divide-[#C5A880]/10">
                  {reviews
                    .slice()
                    .sort(
                      (a, b) =>
                        new Date(b.createdAt).getTime() -
                        new Date(a.createdAt).getTime(),
                    )
                    .map((review) => (
                      <article key={review._id} className="p-5 sm:p-6">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                          <div>
                            <p className="font-semibold text-[#FBF9F4]/90">
                              {getCustomer(review.user)}
                            </p>

                            {getEmail(review.user) && (
                              <p className="mt-1 text-xs text-[#FBF9F4]/40">
                                {getEmail(review.user)}
                              </p>
                            )}

                            <p className="mt-2 text-xs text-[#FBF9F4]/40">
                              Submitted: {formatDate(review.createdAt)}
                            </p>
                          </div>

                          <div className="flex flex-col gap-2 sm:items-end">
                            <StarRating rating={review.rating} />

                            {review.isVerifiedPurchase ? (
                              <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
                                Verified Purchase
                              </span>
                            ) : (
                              <span className="text-xs text-[#FBF9F4]/35">
                                Not verified
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-5 rounded-lg border border-[#C5A880]/10 bg-[#0A1124]/70 p-4">
                          <p className="whitespace-pre-wrap text-sm leading-6 text-[#FBF9F4]/75">
                            {review.comment}
                          </p>
                        </div>

                        <div className="mt-5 flex justify-end border-t border-[#C5A880]/10 pt-4">
                          <button
                            type="button"
                            onClick={() => deleteReview(review._id)}
                            disabled={deletingId !== null}
                            className="rounded-lg border border-rose-400/35 px-4 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-400 hover:text-[#0A1124] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {deletingId === review._id
                              ? "Deleting..."
                              : "Delete Review"}
                          </button>
                        </div>
                      </article>
                    ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
