"use client";

import { useCallback, useEffect, useState } from "react";

interface ReviewUser {
  name?: string;
  email?: string;
}

interface ReviewProduct {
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

function getCustomer(user: Review["user"]) {
  if (!user) return "Unknown customer";

  if (typeof user === "string") {
    return user;
  }

  return user.name || user.email || "Customer";
}

function getEmail(user: Review["user"]) {
  if (!user || typeof user === "string") {
    return "";
  }

  return user.email || "";
}

function getProductName(product: Review["product"]) {
  if (!product) return "Deleted product";

  if (typeof product === "string") {
    return product;
  }

  return product.name || "Unnamed product";
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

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
    fetchReviews();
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

      setReviews((currentReviews) =>
        currentReviews.filter((review) => review._id !== reviewId),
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

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((total, review) => total + review.rating, 0) /
        reviews.length
      : 0;

  return (
    <main className="min-h-screen bg-black px-4 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold">Admin Reviews</h1>
            <p className="mt-2 text-gray-400">
              View and manage customer product reviews.
            </p>
          </div>

          <button
            onClick={fetchReviews}
            disabled={loading || deletingId !== null}
            className="rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium transition hover:bg-gray-800 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh Reviews"}
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-800 bg-red-950/40 p-4 text-red-300">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-6 rounded-lg border border-green-800 bg-green-950/40 p-4 text-green-300">
            {message}
          </div>
        )}

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
            <p className="text-sm text-gray-400">Total Reviews</p>
            <p className="mt-2 text-3xl font-bold">{reviews.length}</p>
          </div>

          <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
            <p className="text-sm text-gray-400">Average Rating</p>
            <p className="mt-2 text-3xl font-bold">
              {averageRating.toFixed(1)}
              <span className="ml-2 text-lg text-yellow-400">★</span>
            </p>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-center text-gray-400">
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-center text-gray-400">
            No reviews found.
          </div>
        ) : (
          <div className="space-y-5">
            {reviews.map((review) => {
              const product =
                review.product && typeof review.product !== "string"
                  ? review.product
                  : null;

              return (
                <section
                  key={review._id}
                  className="rounded-xl border border-gray-800 bg-gray-900 p-5 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-lg font-semibold">
                        {getProductName(review.product)}
                      </p>

                      <p className="mt-2 text-sm text-gray-400">
                        Customer: {getCustomer(review.user)}
                      </p>

                      {getEmail(review.user) && (
                        <p className="mt-1 text-sm text-gray-500">
                          {getEmail(review.user)}
                        </p>
                      )}

                      <p className="mt-2 text-xs text-gray-500">
                        Submitted: {formatDate(review.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:items-end">
                      <div className="text-xl tracking-wide text-yellow-400">
                        {"★".repeat(Math.max(0, Math.min(5, review.rating)))}
                        <span className="text-gray-600">
                          {"★".repeat(
                            5 - Math.max(0, Math.min(5, review.rating)),
                          )}
                        </span>
                        <span className="ml-2 text-sm text-white">
                          {review.rating}/5
                        </span>
                      </div>

                      {review.isVerifiedPurchase && (
                        <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-400">
                          Verified Purchase
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 rounded-lg border border-gray-800 bg-black/40 p-4">
                    <p className="whitespace-pre-wrap text-sm leading-6 text-gray-300">
                      {review.comment}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-col justify-between gap-3 border-t border-gray-800 pt-4 sm:flex-row sm:items-center">
                    <p className="text-xs text-gray-500">
                      Review ID: {review._id}
                    </p>

                    <button
                      onClick={() => deleteReview(review._id)}
                      disabled={deletingId !== null}
                      className="rounded-lg border border-red-800 px-4 py-2 text-sm font-medium text-red-400 transition hover:bg-red-950 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === review._id
                        ? "Deleting..."
                        : "Delete Review"}
                    </button>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
