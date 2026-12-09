"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatISTDate, formatISTDateTime } from "@/lib/date-time";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "rejected"
  | "return_requested"
  | "returned"
  | "return_rejected";

type OrderFilter = "all" | "active" | "delivered" | "cancelled" | "returns";

interface OrderItem {
  product: string | { _id: string };
  name: string;
  price: number;
  quantity: number;
  image: string;
  variant?: string;
}

interface StatusHistoryEntry {
  status: OrderStatus;
  role: "user" | "admin";
  note?: string;
  changedAt: string;
}

interface Order {
  _id: string;
  orderNumber?: string;
  items: OrderItem[];
  subtotal?: number;
  shippingFee?: number;
  total?: number;
  totalAmount: number;
  status: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  deliveredAt?: string;
  createdAt: string;
}

interface Review {
  _id: string;
  product:
    | {
        _id: string;
        name: string;
      }
    | string;
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

interface OrdersResponse {
  orders: Order[];
  pagination: {
    page: number;
    limit: number;
    totalOrders: number;
    totalPages: number;
  };
}

const RETURN_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const statusLabels: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rejected: "Rejected",
  return_requested: "Return Requested",
  returned: "Returned",
  return_rejected: "Return Rejected",
};

const filters: { value: OrderFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "returns", label: "Returns" },
];

function getStatusStyle(status: OrderStatus) {
  switch (status) {
    case "delivered":
    case "returned":
      return "bg-green-500/10 text-green-400";
    case "cancelled":
    case "rejected":
    case "return_rejected":
      return "bg-red-500/10 text-red-400";
    case "shipped":
      return "bg-blue-500/10 text-blue-400";
    case "confirmed":
      return "bg-purple-500/10 text-purple-400";
    case "return_requested":
      return "bg-orange-500/10 text-orange-400";
    default:
      return "bg-yellow-500/10 text-yellow-400";
  }
}

function getDeliveredDate(order: Order): Date | null {
  if (order.deliveredAt) {
    const date = new Date(order.deliveredAt);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const deliveredEntry = order.statusHistory?.find(
    (entry) => entry.status === "delivered",
  );

  if (!deliveredEntry) return null;

  const date = new Date(deliveredEntry.changedAt);
  return Number.isNaN(date.getTime()) ? null : date;
}

function canRequestReturn(order: Order) {
  if (order.status !== "delivered") return false;

  const deliveredDate = getDeliveredDate(order);
  if (!deliveredDate) return false;

  return Date.now() <= deliveredDate.getTime() + RETURN_WINDOW_MS;
}

function getProductId(product: string | { _id: string }) {
  return typeof product === "string" ? product : product._id;
}

function ReviewStars({
  rating,
  interactive = false,
  onChange,
}: {
  rating: number;
  interactive?: boolean;
  onChange?: (value: number) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={!interactive}
          onClick={() => onChange?.(star)}
          aria-label={`${star} star${star > 1 ? "s" : ""}`}
          className={`text-xl transition ${
            star <= rating ? "text-yellow-400" : "text-zinc-600"
          } ${interactive ? "cursor-pointer hover:scale-110" : "cursor-default"}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function matchesFilter(order: Order, filter: OrderFilter) {
  switch (filter) {
    case "active":
      return ["pending", "confirmed", "shipped"].includes(order.status);

    case "delivered":
      return order.status === "delivered";

    case "cancelled":
      return ["cancelled", "rejected"].includes(order.status);

    case "returns":
      return ["return_requested", "returned", "return_rejected"].includes(
        order.status,
      );

    default:
      return true;
  }
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Record<string, Review[]>>({});
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [activeFilter, setActiveFilter] = useState<OrderFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState("");

  const filteredOrders = useMemo(
    () => orders.filter((order) => matchesFilter(order, activeFilter)),
    [orders, activeFilter],
  );

  const filterCounts = useMemo(() => {
    return {
      all: orders.length,
      active: orders.filter((order) => matchesFilter(order, "active")).length,
      delivered: orders.filter((order) => order.status === "delivered").length,
      cancelled: orders.filter((order) => matchesFilter(order, "cancelled"))
        .length,
      returns: orders.filter((order) => matchesFilter(order, "returns")).length,
    };
  }, [orders]);

  const fetchOrders = useCallback(async () => {
    try {
      setError("");

      const response = await fetch("/api/orders", {
        cache: "no-store",
      });

      if (response.status === 401) {
        setError("Please login to view your orders.");
        setOrders([]);
        return;
      }

      const data: OrdersResponse = await response.json();

      if (!response.ok) {
        throw new Error("Failed to fetch orders");
      }

      const fetchedOrders = data.orders || [];
      setOrders(fetchedOrders);

      const deliveredOrders = fetchedOrders.filter(
        (order) => order.status === "delivered",
      );

      const reviewResults = await Promise.all(
        deliveredOrders.map(async (order) => {
          try {
            const reviewResponse = await fetch(
              `/api/orders/${order._id}/reviews`,
              { cache: "no-store" },
            );

            if (!reviewResponse.ok) return [order._id, []] as const;

            const reviewData = await reviewResponse.json();

            return [order._id, reviewData.reviews || []] as const;
          } catch {
            return [order._id, []] as const;
          }
        }),
      );

      const reviewMap: Record<string, Review[]> = {};

      for (const [orderId, orderReviews] of reviewResults) {
        reviewMap[orderId] = orderReviews;
      }

      setReviews(reviewMap);
    } catch {
      setError("Unable to load your orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  async function updateOrder(
    order: Order,
    status: "cancelled" | "return_requested",
  ) {
    const actionName =
      status === "cancelled" ? "cancel this order" : "request a return";

    const reason = window.prompt(
      `Please provide a reason to ${actionName} (3–500 characters):`,
    );

    if (reason === null) return;

    const trimmedReason = reason.trim();

    if (trimmedReason.length < 3 || trimmedReason.length > 500) {
      setActionMessage("Please provide a reason between 3 and 500 characters.");
      return;
    }

    try {
      setUpdatingOrderId(order._id);
      setActionMessage("");

      const response = await fetch(`/api/orders/${order._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status,
          reason: trimmedReason,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update order.");
      }

      setActionMessage(data.message || "Order updated successfully.");
      await fetchOrders();
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setUpdatingOrderId(null);
    }
  }

  async function submitReview(order: Order, item: OrderItem) {
    const productId = getProductId(item.product);
    const reviewKey = `${order._id}-${productId}`;
    const rating = ratings[reviewKey] || 0;
    const comment = (comments[reviewKey] || "").trim();

    if (rating < 1 || rating > 5) {
      setActionMessage("Please select a rating between 1 and 5 stars.");
      return;
    }

    if (comment.length < 3 || comment.length > 1000) {
      setActionMessage("Review must contain between 3 and 1000 characters.");
      return;
    }

    try {
      setSubmittingReview(reviewKey);
      setActionMessage("");

      const response = await fetch(`/api/orders/${order._id}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId,
          rating,
          comment,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit review.");
      }

      setActionMessage("Your review was submitted successfully.");

      setRatings((previous) => {
        const updated = { ...previous };
        delete updated[reviewKey];
        return updated;
      });

      setComments((previous) => {
        const updated = { ...previous };
        delete updated[reviewKey];
        return updated;
      });

      await fetchOrders();
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setSubmittingReview(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 px-6 py-16 text-center text-zinc-400">
        Loading your orders...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-950 px-6 py-16 text-center">
        <p className="mb-5 text-red-400">{error}</p>
        <Link
          href="/login"
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-white transition hover:bg-indigo-500"
        >
          Login
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-4 pt-0 pb-10 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">My Orders</h1>
            <p className="mt-2 text-sm text-zinc-400">
              View your orders, track their status, and manage returns.
            </p>
          </div>

          <Link
            href="/products"
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500"
          >
            Continue Shopping
          </Link>
        </div>

        {actionMessage && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-200"
          >
            {actionMessage}
          </div>
        )}

        {orders.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            {filters.map((filter) => {
              const selected = activeFilter === filter.value;

              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setActiveFilter(filter.value)}
                  aria-pressed={selected}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                    selected
                      ? "border-indigo-500 bg-indigo-600 text-white"
                      : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500 hover:bg-zinc-800"
                  }`}
                >
                  {filter.label} ({filterCounts[filter.value]})
                </button>
              );
            })}
          </div>
        )}

        {orders.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-10 text-center">
            <h2 className="text-xl font-semibold">No orders yet</h2>
            <p className="mt-2 text-zinc-400">
              Your orders will appear here after checkout.
            </p>
            <Link
              href="/products"
              className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-white transition hover:bg-indigo-500"
            >
              Browse Products
            </Link>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-10 text-center">
            <h2 className="text-xl font-semibold">No matching orders</h2>
            <p className="mt-2 text-zinc-400">
              There are no orders in this category.
            </p>
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              className="mt-5 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
            >
              Show All Orders
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredOrders.map((order) => {
              const deliveredDate = getDeliveredDate(order);
              const showCancel =
                order.status === "pending" || order.status === "confirmed";
              const showReturn = canRequestReturn(order);
              const isUpdating = updatingOrderId === order._id;
              const orderReviews = reviews[order._id] || [];
              const itemCount = order.items.reduce(
                (sum, item) => sum + item.quantity,
                0,
              );

              return (
                <section
                  key={order._id}
                  className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 p-5">
                    <div>
                      <p className="text-sm text-zinc-400">Order Number</p>
                      <p className="mt-1 break-all font-semibold">
                        {order.orderNumber || `#${order._id}`}
                      </p>

                      <p className="mt-2 text-sm text-zinc-400">
                        Placed on{" "}
                        {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>

                      <p className="mt-1 text-sm text-zinc-400">
                        {itemCount} item(s)
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                          order.status,
                        )}`}
                      >
                        {statusLabels[order.status] || order.status}
                      </span>

                      <p className="mt-2 text-lg font-bold">
                        ₹
                        {(order.total ?? order.totalAmount).toLocaleString(
                          "en-IN",
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4 p-5">
                    <h3 className="font-semibold">Items</h3>

                    {order.items.map((item, index) => {
                      const productId = getProductId(item.product);
                      const reviewKey = `${order._id}-${productId}`;
                      const existingReview = orderReviews.find(
                        (review) => getProductId(review.product) === productId,
                      );

                      return (
                        <div
                          key={`${productId}-${index}`}
                          className="border-b border-zinc-800 pb-4 last:border-0 last:pb-0"
                        >
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex min-w-0 items-center gap-4">
                              <Link
                                href={`/products/${productId}`}
                                className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-zinc-700 bg-white transition hover:opacity-80"
                                title={`View ${item.name}`}
                              >
                                {item.image ? (
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="h-full w-full object-contain p-1"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center bg-zinc-800 text-xs text-zinc-400">
                                    No Image
                                  </div>
                                )}
                              </Link>

                              <div className="min-w-0">
                                <Link
                                  href={`/products/${productId}`}
                                  className="block truncate font-medium transition hover:text-indigo-400"
                                >
                                  {item.name}
                                </Link>

                                {item.variant && (
                                  <p className="mt-1 text-sm text-indigo-300">
                                    Variant: {item.variant}
                                  </p>
                                )}

                                <p className="mt-1 text-sm text-zinc-400">
                                  ₹{item.price.toLocaleString("en-IN")} ×{" "}
                                  {item.quantity}
                                </p>
                              </div>
                            </div>

                            <p className="shrink-0 font-medium">
                              ₹
                              {(item.price * item.quantity).toLocaleString(
                                "en-IN",
                              )}
                            </p>
                          </div>

                          {order.status === "delivered" && (
                            <div className="mt-4 rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
                              {existingReview ? (
                                <div>
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-semibold text-green-400">
                                      Your Review
                                    </p>
                                    <span className="text-xs text-zinc-500">
                                      {existingReview.isVerifiedPurchase
                                        ? "Verified Purchase"
                                        : "Review"}
                                    </span>
                                  </div>

                                  <div className="mt-2">
                                    <ReviewStars
                                      rating={existingReview.rating}
                                    />
                                  </div>

                                  <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-300">
                                    {existingReview.comment}
                                  </p>

                                  <p className="mt-2 text-xs text-zinc-500">
                                    Submitted on{" "}
                                    {new Date(
                                      existingReview.createdAt,
                                    ).toLocaleDateString("en-IN")}
                                  </p>
                                </div>
                              ) : (
                                <div>
                                  <p className="font-semibold">
                                    Rate this product
                                  </p>

                                  <p className="mt-1 text-sm text-zinc-400">
                                    Share your experience with this product.
                                  </p>

                                  <div className="mt-3">
                                    <ReviewStars
                                      rating={ratings[reviewKey] || 0}
                                      interactive
                                      onChange={(value) =>
                                        setRatings((previous) => ({
                                          ...previous,
                                          [reviewKey]: value,
                                        }))
                                      }
                                    />
                                  </div>

                                  <textarea
                                    value={comments[reviewKey] || ""}
                                    onChange={(event) =>
                                      setComments((previous) => ({
                                        ...previous,
                                        [reviewKey]: event.target.value,
                                      }))
                                    }
                                    placeholder="Write your review (3–1000 characters)"
                                    rows={3}
                                    maxLength={1000}
                                    className="mt-3 w-full resize-y rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-indigo-500"
                                  />

                                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                    <span className="text-xs text-zinc-500">
                                      {(comments[reviewKey] || "").length}/1000
                                      characters
                                    </span>

                                    <button
                                      type="button"
                                      disabled={submittingReview === reviewKey}
                                      onClick={() => submitReview(order, item)}
                                      className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {submittingReview === reviewKey
                                        ? "Submitting..."
                                        : "Submit Review"}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="border-t border-zinc-800 p-5">
                    <h3 className="mb-4 font-semibold">Order Timeline</h3>

                    {order.statusHistory?.length ? (
                      <div className="space-y-4">
                        {order.statusHistory.map((entry, index) => (
                          <div
                            key={`${entry.status}-${entry.changedAt}-${index}`}
                            className="flex gap-3"
                          >
                            <div className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-500" />

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-medium">
                                  {statusLabels[entry.status] || entry.status}
                                </span>
                                <span className="text-xs text-zinc-500">
                                  {entry.role === "admin"
                                    ? "Updated by Admin"
                                    : "Updated by You"}
                                </span>
                              </div>

                              <p className="mt-1 text-xs text-zinc-500">
                                {new Date(entry.changedAt).toLocaleString(
                                  "en-IN",
                                )}
                              </p>

                              {entry.note && (
                                <p className="mt-1 text-sm text-zinc-400">
                                  Reason: {entry.note}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-zinc-500">
                        No status history is available for this order.
                      </p>
                    )}

                    {deliveredDate && (
                      <p className="mt-4 text-sm text-green-400">
                        Delivered on {deliveredDate.toLocaleDateString("en-IN")}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3 border-t border-zinc-800 p-5">
                    <Link
                      href={`/orders/${order._id}`}
                      className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
                    >
                      View Details
                    </Link>

                    {showCancel && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => updateOrder(order, "cancelled")}
                        className="rounded-lg border border-red-500/40 px-4 py-2 text-sm font-medium text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isUpdating ? "Please wait..." : "Cancel Order"}
                      </button>
                    )}

                    {showReturn && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => updateOrder(order, "return_requested")}
                        className="rounded-lg border border-orange-500/40 px-4 py-2 text-sm font-medium text-orange-400 transition hover:bg-orange-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isUpdating ? "Please wait..." : "Request Return"}
                      </button>
                    )}
                  </div>

                  {order.status === "delivered" && !showReturn && (
                    <div className="border-t border-zinc-800 px-5 py-4 text-sm text-zinc-500">
                      The 7-day return period has expired or the delivery date
                      is unavailable.
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
