"use client";

import { useCallback, useEffect, useState } from "react";

import type { OrderStatus } from "@/models/Order";
import {
  ORDER_STATUS_TRANSITIONS,
  STATUSES_REQUIRING_REASON,
} from "@/lib/order-status";

interface OrderItem {
  name: string;
  variant?: string;
  price: number;
  quantity: number;
  image?: string;
}

interface Order {
  _id: string;
  orderNumber?: string;
  user:
    | {
        name?: string;
        email?: string;
      }
    | string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  totalOrders: number;
  totalPages: number;
}

type StatusFilter = "all" | OrderStatus;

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

// These are the filters specified in the official assignment.
const statusFilters: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "rejected", label: "Rejected" },
  { value: "return_requested", label: "Return Requested" },
  { value: "returned", label: "Returned" },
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

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    totalOrders: 0,
    totalPages: 0,
  });

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }

      const response = await fetch(`/api/admin/orders?${params.toString()}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load orders");
      }

      setOrders(data.orders || []);

      setPagination(
        data.pagination || {
          page,
          limit: 10,
          totalOrders: 0,
          totalPages: 0,
        },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  async function updateStatus(orderId: string, newStatus: OrderStatus) {
    let reason = "";

    if (STATUSES_REQUIRING_REASON.includes(newStatus)) {
      const enteredReason = window.prompt(
        `Enter the reason for ${statusLabels[newStatus]} (3–500 characters):`,
      );

      if (enteredReason === null) return;

      reason = enteredReason.trim();

      if (reason.length < 3 || reason.length > 500) {
        setError("Please provide a reason between 3 and 500 characters.");
        return;
      }
    }

    try {
      setUpdatingId(orderId);
      setError("");
      setMessage("");

      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: newStatus,
          ...(reason ? { reason } : {}),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Status update failed");
      }

      setMessage("Order status updated successfully.");

      await fetchOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setUpdatingId(null);
    }
  }

  function getCustomer(order: Order) {
    if (typeof order.user === "string") {
      return order.user;
    }

    return order.user?.name || order.user?.email || "Customer";
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <main className="min-h-screen bg-black px-4 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold">Admin Orders</h1>
            <p className="mt-2 text-gray-400">
              View and manage customer orders.
            </p>
          </div>

          <button
            onClick={fetchOrders}
            disabled={loading || updatingId !== null}
            className="rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium transition hover:bg-gray-800 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh Orders"}
          </button>
        </div>

        {/* Order status filters */}
        <div className="mb-6 rounded-xl border border-gray-800 bg-gray-900 p-4">
          <p className="mb-3 text-sm font-medium text-gray-300">
            Filter Orders by Status
          </p>

          <div className="flex flex-wrap gap-2">
            {statusFilters.map((filter) => {
              const isActive = statusFilter === filter.value;

              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(filter.value);
                    setPage(1);
                    setMessage("");
                  }}
                  aria-pressed={isActive}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? "border-white bg-white text-black"
                      : "border-gray-700 bg-gray-950 text-gray-300 hover:border-gray-500 hover:bg-gray-800"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search */}
        <div className="mb-6 rounded-xl border border-gray-800 bg-gray-900 p-4">
          <label
            htmlFor="order-search"
            className="mb-2 block text-sm font-medium text-gray-300"
          >
            Search Orders
          </label>

          <input
            id="order-search"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search by order number, customer, email, phone, city..."
            className="w-full rounded-lg border border-gray-700 bg-gray-950 px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-white"
          />

          <p className="mt-2 text-xs text-gray-500">
            Search by order number, customer name, email, phone, city, postal
            code, or order ID.
          </p>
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

        {loading ? (
          <div className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-center text-gray-400">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-center text-gray-400">
            {search.trim()
              ? "No orders match your search and selected status."
              : statusFilter !== "all"
                ? `No ${statusLabels[statusFilter]} orders found.`
                : "No orders found."}
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const nextStatuses = ORDER_STATUS_TRANSITIONS[order.status];
              const isUpdating = updatingId === order._id;

              return (
                <section
                  key={order._id}
                  className="rounded-xl border border-gray-800 bg-gray-900 p-5 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-gray-800 pb-5 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-sm text-gray-400">Order Number</p>
                      <p className="mt-1 font-mono text-sm">
                        {order.orderNumber || order._id}
                      </p>

                      <p className="mt-3 text-sm text-gray-400">Order ID</p>
                      <p className="mt-1 break-all font-mono text-xs text-gray-500">
                        {order._id}
                      </p>

                      <p className="mt-3 text-sm text-gray-400">Customer</p>
                      <p className="mt-1 font-medium">{getCustomer(order)}</p>

                      {typeof order.user !== "string" && order.user?.email && (
                        <p className="mt-1 text-sm text-gray-400">
                          {order.user.email}
                        </p>
                      )}

                      <p className="mt-2 text-sm text-gray-400">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:items-end">
                      <span className="text-sm text-gray-400">
                        Current status:
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                          order.status,
                        )}`}
                      >
                        {statusLabels[order.status]}
                      </span>

                      <label
                        htmlFor={`status-${order._id}`}
                        className="mt-2 text-sm text-gray-400"
                      >
                        Update status
                      </label>

                      <select
                        id={`status-${order._id}`}
                        value={order.status}
                        disabled={isUpdating || nextStatuses.length === 0}
                        onChange={(event) =>
                          updateStatus(
                            order._id,
                            event.target.value as OrderStatus,
                          )
                        }
                        className="rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white outline-none focus:border-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <option value={order.status}>
                          {statusLabels[order.status]}
                        </option>

                        {nextStatuses
                          .filter((status) => status !== "return_requested")
                          .map((status) => (
                            <option key={status} value={status}>
                              {statusLabels[status]}
                              {STATUSES_REQUIRING_REASON.includes(status)
                                ? " (Reason required)"
                                : ""}
                            </option>
                          ))}
                      </select>

                      {isUpdating && (
                        <p className="text-xs text-gray-400">Updating...</p>
                      )}

                      {nextStatuses.filter(
                        (status) => status !== "return_requested",
                      ).length === 0 && (
                        <p className="text-xs text-gray-500">
                          No further status changes available.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3 py-5">
                    {order.items.map((item, index) => (
                      <div
                        key={`${order._id}-${index}`}
                        className="flex justify-between gap-4 text-sm"
                      >
                        <div>
                          <p className="font-medium">{item.name}</p>

                          {item.variant && (
                            <p className="mt-1 text-xs text-indigo-300">
                              Variant: {item.variant}
                            </p>
                          )}

                          <p className="mt-1 text-gray-400">
                            ₹{item.price.toFixed(2)} × {item.quantity}
                          </p>
                        </div>

                        <p className="shrink-0">
                          ₹{(item.price * item.quantity).toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between border-t border-gray-800 pt-4 text-lg font-semibold">
                    <span>Order Total</span>
                    <span>₹{order.totalAmount.toFixed(2)}</span>
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {!loading && pagination.totalPages > 1 && (
          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-xl border border-gray-800 bg-gray-900 p-4 sm:flex-row">
            <p className="text-sm text-gray-400">
              Showing page {pagination.page} of {pagination.totalPages} (
              {pagination.totalOrders} orders)
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                className="rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm text-gray-300">
                {pagination.page} / {pagination.totalPages}
              </span>

              <button
                type="button"
                onClick={() =>
                  setPage((current) =>
                    Math.min(pagination.totalPages, current + 1),
                  )
                }
                disabled={page >= pagination.totalPages}
                className="rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {!loading && pagination.totalOrders > 0 && (
          <p className="mt-4 text-center text-xs text-gray-500">
            Total orders: {pagination.totalOrders}
          </p>
        )}
      </div>
    </main>
  );
}
