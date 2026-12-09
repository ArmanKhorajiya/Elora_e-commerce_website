"use client";

import { useCallback, useEffect, useState, type KeyboardEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { formatISTDate, formatISTDateTime } from "@/lib/date-time";
import type { OrderStatus } from "@/models/Order";
import {
  ORDER_STATUS_TRANSITIONS,
  STATUSES_REQUIRING_REASON,
} from "@/lib/order-status";
import { updateAdminOrderStatusAction } from "@/actions/order.actions";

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

type StatusFilter =
  | "all"
  | OrderStatus
  | "confirmed,shipped"
  | "cancelled,rejected";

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

const confirmationRequired: OrderStatus[] = [
  "rejected",
  "cancelled",
  "returned",
  "return_rejected",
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
  const searchParams = useSearchParams();
  const router = useRouter();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() => {
    const status = searchParams.get("status");

    if (!status || status === "all") return "all";

    const validStatuses = [
      "pending",
      "confirmed",
      "shipped",
      "delivered",
      "cancelled",
      "rejected",
      "return_requested",
      "returned",
      "return_rejected",
    ];

    const requestedStatuses = status.split(",");

    return requestedStatuses.every((item) => validStatuses.includes(item))
      ? (status as StatusFilter)
      : "all";
  });

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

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
        limit: String(limit),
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
          limit,
          totalOrders: 0,
          totalPages: 0,
        },
      );

      if (
        data.pagination?.totalPages > 0 &&
        page > data.pagination.totalPages
      ) {
        setPage(data.pagination.totalPages);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, limit]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  async function updateStatus(orderId: string, newStatus: OrderStatus) {
    const label = statusLabels[newStatus];

    if (confirmationRequired.includes(newStatus)) {
      const confirmed = window.confirm(
        `Are you sure you want to change this order to ${label}?`,
      );

      if (!confirmed) return;
    }

    let reason = "";

    const adminReasonRequired =
      STATUSES_REQUIRING_REASON.includes(newStatus) &&
      newStatus !== "cancelled" &&
      newStatus !== "rejected";

    if (adminReasonRequired) {
      const enteredReason = window.prompt(
        `Enter the reason for ${label} (3–500 characters):`,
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

      const result = await updateAdminOrderStatusAction({
        orderId,
        status: newStatus,
        reason,
      });

      if (!result.success) {
        throw new Error(result.message);
      }

      setMessage(result.message);

      await fetchOrders();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setUpdatingId(null);
    }
  }

  function getCustomer(order: Order) {
    if (typeof order.user === "string") {
      return {
        name: order.user,
        email: "",
      };
    }

    return {
      name: order.user?.name || order.user?.email || "Customer",
      email: order.user?.email || "",
    };
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function openOrderDetails(orderId: string) {
    router.push(`/admin/orders/${orderId}`);
  }

  function handleRowKeyDown(
    event: KeyboardEvent<HTMLTableRowElement>,
    orderId: string,
  ) {
    const target = event.target as HTMLElement;

    if (target.closest("button, a, select, input")) {
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openOrderDetails(orderId);
    }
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
            <p className="mt-2 text-sm text-gray-400">
              Total Orders: {pagination.totalOrders}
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

          <div className="mt-3 flex justify-end">
            <select
              value={limit}
              onChange={(event) => {
                setLimit(Number(event.target.value));
                setPage(1);
              }}
              aria-label="Orders per page"
              className="rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white outline-none focus:border-white"
            >
              <option value={5}>5 per page</option>
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
            </select>
          </div>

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
                ? `No ${
                    statusFilter === "confirmed,shipped"
                      ? "In Progress"
                      : statusFilter === "cancelled,rejected"
                        ? "Cancelled / Rejected"
                        : statusLabels[statusFilter as OrderStatus]
                  } orders found.`
                : "No orders found."}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
            <div className="overflow-x-auto">
              <table className="w-full min-w-262.5 text-left text-sm">
                <thead className="border-b border-gray-800 bg-gray-950 text-xs uppercase tracking-wide text-gray-400">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Order Number</th>
                    <th className="px-5 py-4 font-semibold">Customer</th>
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 font-semibold">Items</th>
                    <th className="px-5 py-4 font-semibold">Total</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Update Status</th>
                    <th className="px-5 py-4 text-right font-semibold">
                      Details
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-800">
                  {orders.map((order) => {
                    const nextStatuses = ORDER_STATUS_TRANSITIONS[order.status];
                    const isUpdating = updatingId === order._id;
                    const customer = getCustomer(order);

                    const itemCount = order.items.reduce(
                      (total, item) => total + item.quantity,
                      0,
                    );

                    return (
                      <tr
                        key={order._id}
                        role="link"
                        tabIndex={0}
                        aria-label={`View details for order ${order.orderNumber || order._id}`}
                        onClick={(event) => {
                          const target = event.target as HTMLElement;

                          if (
                            target.closest("button, a, select, input, label")
                          ) {
                            return;
                          }

                          openOrderDetails(order._id);
                        }}
                        onKeyDown={(event) =>
                          handleRowKeyDown(event, order._id)
                        }
                        className="cursor-pointer transition hover:bg-gray-800/70 focus:bg-gray-800/70 focus:outline-none"
                      >
                        <td className="px-5 py-5">
                          <p className="font-mono font-medium text-white">
                            {order.orderNumber || order._id}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            ID: {order._id.slice(-8)}
                          </p>
                        </td>

                        <td className="px-5 py-5">
                          <p className="font-medium text-white">
                            {customer.name}
                          </p>
                          {customer.email && (
                            <p className="mt-1 text-xs text-gray-400">
                              {customer.email}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-5 text-gray-300">
                          {formatDate(order.createdAt)}
                        </td>

                        <td className="px-5 py-5 text-gray-300">{itemCount}</td>

                        <td className="whitespace-nowrap px-5 py-5 font-semibold text-white">
                          ₹{order.totalAmount.toFixed(2)}
                        </td>

                        <td className="px-5 py-5">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                              order.status,
                            )}`}
                          >
                            {statusLabels[order.status]}
                          </span>
                        </td>

                        <td className="px-5 py-5">
                          <select
                            aria-label={`Update status for order ${order.orderNumber || order._id}`}
                            value={order.status}
                            disabled={isUpdating || nextStatuses.length === 0}
                            onClick={(event) => event.stopPropagation()}
                            onKeyDown={(event) => event.stopPropagation()}
                            onChange={(event) =>
                              updateStatus(
                                order._id,
                                event.target.value as OrderStatus,
                              )
                            }
                            className="w-44 rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-xs text-white outline-none focus:border-white disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <option value={order.status}>
                              {statusLabels[order.status]}
                            </option>

                            {nextStatuses
                              .filter((status) => status !== "return_requested")
                              .map((status) => (
                                <option key={status} value={status}>
                                  {statusLabels[status]}
                                  {STATUSES_REQUIRING_REASON.includes(status) &&
                                  status !== "cancelled" &&
                                  status !== "rejected"
                                    ? " (Reason required)"
                                    : ""}
                                </option>
                              ))}
                          </select>

                          {isUpdating && (
                            <p className="mt-1 text-xs text-gray-400">
                              Updating...
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-5 text-right">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              openOrderDetails(order._id);
                            }}
                            className="whitespace-nowrap rounded-lg border border-gray-600 px-3 py-2 text-xs font-semibold text-white transition hover:border-white hover:bg-white hover:text-black"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t border-gray-800 px-5 py-3 text-xs text-gray-500">
              Click anywhere on an order row or select View Details to open the
              complete order information.
            </div>
          </div>
        )}

        {!loading && pagination.totalPages > 1 && (
          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-xl border border-gray-800 bg-gray-900 p-4 sm:flex-row">
            <p className="text-sm text-gray-400">
              Showing page {pagination.page} of {pagination.totalPages} (
              {pagination.totalOrders} orders)
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                className="rounded-lg border border-gray-700 px-3 py-2 text-sm font-medium transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              {Array.from(
                { length: pagination.totalPages },
                (_, index) => index + 1,
              ).map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  aria-current={page === pageNumber ? "page" : undefined}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    page === pageNumber
                      ? "border-white bg-white text-black"
                      : "border-gray-700 text-gray-300 hover:bg-gray-800"
                  }`}
                >
                  {pageNumber}
                </button>
              ))}

              <button
                type="button"
                onClick={() =>
                  setPage((current) =>
                    Math.min(pagination.totalPages, current + 1),
                  )
                }
                disabled={page >= pagination.totalPages}
                className="rounded-lg border border-gray-700 px-3 py-2 text-sm font-medium transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
