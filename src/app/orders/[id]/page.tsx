"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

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

interface OrderItem {
  product:
    | string
    | {
        _id: string;
        name?: string;
        price?: number;
        images?: string[];
      };
  name: string;
  price: number;
  quantity: number;
  image?: string;
  variant?: string;
}

interface StatusHistoryEntry {
  status: OrderStatus;
  role: "user" | "admin";
  note?: string;
  changedAt: string;
}

interface ShippingAddress {
  fullName?: string;
  name?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  pincode?: string;
  country?: string;
}

interface Order {
  _id: string;
  orderNumber?: string;
  items: OrderItem[];
  subtotal?: number;
  shippingFee?: number;
  total?: number;
  totalAmount: number;
  paymentMethod?: "COD";
  status: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  deliveredAt?: string;
  createdAt: string;
  shippingAddress?: ShippingAddress;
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

function formatPrice(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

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
  const deliveredAt =
    order.deliveredAt ??
    order.statusHistory?.find((entry) => entry.status === "delivered")
      ?.changedAt;

  if (!deliveredAt) return null;

  const date = new Date(deliveredAt);
  return Number.isNaN(date.getTime()) ? null : date;
}

function canRequestReturn(order: Order) {
  if (order.status !== "delivered") return false;

  const deliveredDate = getDeliveredDate(order);

  return (
    deliveredDate !== null &&
    Date.now() <= deliveredDate.getTime() + RETURN_WINDOW_MS
  );
}

function getItemImage(item: OrderItem) {
  if (item.image) return item.image;

  if (typeof item.product === "object" && item.product !== null) {
    return item.product.images?.[0] || "";
  }

  return "";
}

export default function OrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  const fetchOrder = useCallback(async () => {
    try {
      setError("");

      const response = await fetch(`/api/orders/${orderId}`, {
        cache: "no-store",
      });

      if (response.status === 401) {
        setError("Please login to view this order.");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load order.");
      }

      setOrder(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load order.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  async function updateOrder(status: "cancelled" | "return_requested") {
    if (!order) return;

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
      setUpdating(true);
      setActionMessage("");

      const response = await fetch(`/api/orders/${orderId}`, {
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
      await fetchOrder();
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 px-6 py-16 text-center text-zinc-400">
        Loading order details...
      </div>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-screen bg-zinc-950 px-4 py-16 text-center text-white">
        <p className="mb-5 text-red-400">{error || "Order not found."}</p>

        {error.includes("login") ? (
          <Link
            href="/login"
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-white hover:bg-indigo-500"
          >
            Login
          </Link>
        ) : (
          <Link
            href="/orders"
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-white hover:bg-indigo-500"
          >
            Back to My Orders
          </Link>
        )}
      </main>
    );
  }

  const showCancel = order.status === "pending" || order.status === "confirmed";

  const showReturn = canRequestReturn(order);
  const deliveredDate = getDeliveredDate(order);

  // Fallbacks keep older orders compatible with the updated page.
  const subtotal =
    order.subtotal ??
    order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const total = order.total ?? order.totalAmount;
  const shippingFee = order.shippingFee ?? Math.max(0, total - subtotal);

  const address = order.shippingAddress;
  const fullName = address?.fullName || address?.name;
  const postalCode = address?.postalCode || address?.pincode;

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/orders"
          className="mb-6 inline-block text-sm text-indigo-400 transition hover:text-indigo-300"
        >
          ← Back to My Orders
        </Link>

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Order Details</h1>

            <p className="mt-2 text-sm text-zinc-400">
              Order Number:{" "}
              <span className="font-semibold text-white">
                {order.orderNumber || `#${order._id}`}
              </span>
            </p>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-sm font-semibold ${getStatusStyle(order.status)}`}
          >
            {statusLabels[order.status] || order.status}
          </span>
        </div>

        {actionMessage && (
          <div className="mb-6 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-200">
            {actionMessage}
          </div>
        )}

        <section className="mb-6 rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <h2 className="mb-4 text-lg font-semibold">Order Information</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm text-zinc-400">Order Date</p>
              <p className="mt-1 font-medium">
                {new Date(order.createdAt).toLocaleString("en-IN")}
              </p>
            </div>

            <div>
              <p className="text-sm text-zinc-400">Payment Method</p>
              <p className="mt-1 font-medium">
                {order.paymentMethod === "COD"
                  ? "Cash on Delivery (COD)"
                  : order.paymentMethod || "Cash on Delivery (COD)"}
              </p>
            </div>
          </div>
        </section>

        <section className="mb-6 rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <h2 className="mb-5 text-lg font-semibold">Ordered Products</h2>

          <div className="space-y-5">
            {order.items.map((item, index) => {
              const image = getItemImage(item);

              return (
                <div
                  key={`${typeof item.product === "string" ? item.product : item.product?._id}-${index}`}
                  className="flex flex-wrap items-center gap-4 border-b border-zinc-800 pb-5 last:border-0 last:pb-0"
                >
                  {image ? (
                    <img
                      src={image}
                      alt={item.name}
                      className="h-20 w-20 rounded-lg border border-zinc-700 object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-xs text-zinc-500">
                      No Image
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium">{item.name}</h3>

                    {item.variant && (
                      <p className="mt-1 text-sm text-indigo-300">
                        Variant: {item.variant}
                      </p>
                    )}

                    <p className="mt-1 text-sm text-zinc-400">
                      {formatPrice(item.price)} × {item.quantity}
                    </p>
                  </div>

                  <p className="font-semibold">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-6 space-y-3 border-t border-zinc-800 pt-5 text-sm">
            <div className="flex justify-between text-zinc-400">
              <span>Subtotal</span>
              <span className="text-white">{formatPrice(subtotal)}</span>
            </div>

            <div className="flex justify-between text-zinc-400">
              <span>Shipping Fee</span>
              <span className="text-green-400">
                {shippingFee === 0 ? "Free" : formatPrice(shippingFee)}
              </span>
            </div>

            <div className="flex justify-between border-t border-zinc-800 pt-4 text-base font-bold">
              <span>Total</span>
              <span>{formatPrice(total)}</span>
            </div>
          </div>
        </section>

        {address && (
          <section className="mb-6 rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="mb-4 text-lg font-semibold">Shipping Address</h2>

            <div className="space-y-1 text-sm text-zinc-300">
              {fullName && (
                <p className="font-semibold text-white">{fullName}</p>
              )}

              {address.phone && <p>Phone: {address.phone}</p>}
              {address.address && <p>{address.address}</p>}

              <p>
                {[address.city, address.state, postalCode]
                  .filter(Boolean)
                  .join(", ")}
              </p>

              {address.country && <p>{address.country}</p>}
            </div>
          </section>
        )}

        <section className="mb-6 rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <h2 className="mb-5 text-lg font-semibold">Order Status Timeline</h2>

          {order.statusHistory?.length ? (
            <div className="space-y-5">
              {order.statusHistory.map((entry, index) => (
                <div
                  key={`${entry.status}-${entry.changedAt}-${index}`}
                  className="flex gap-4"
                >
                  <div className="mt-1.5 h-3 w-3 shrink-0 rounded-full bg-indigo-500" />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">
                        {statusLabels[entry.status] || entry.status}
                      </span>

                      <span className="text-xs text-zinc-500">
                        {entry.role === "admin"
                          ? "Updated by Admin"
                          : "Updated by You"}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-zinc-500">
                      {new Date(entry.changedAt).toLocaleString("en-IN")}
                    </p>

                    {entry.note && (
                      <p className="mt-2 text-sm text-zinc-400">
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
        </section>

        {(showCancel || showReturn) && (
          <section className="flex flex-wrap gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            {showCancel && (
              <button
                type="button"
                disabled={updating}
                onClick={() => updateOrder("cancelled")}
                className="rounded-lg border border-red-500/40 px-4 py-2 text-sm font-medium text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
              >
                {updating ? "Please wait..." : "Cancel Order"}
              </button>
            )}

            {showReturn && (
              <button
                type="button"
                disabled={updating}
                onClick={() => updateOrder("return_requested")}
                className="rounded-lg border border-orange-500/40 px-4 py-2 text-sm font-medium text-orange-400 transition hover:bg-orange-500/10 disabled:opacity-50"
              >
                {updating ? "Please wait..." : "Request Return"}
              </button>
            )}
          </section>
        )}

        {order.status === "delivered" && !showReturn && (
          <p className="mt-4 text-sm text-zinc-500">
            The 7-day return period has expired or the delivery date is
            unavailable.
          </p>
        )}
      </div>
    </main>
  );
}
