"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { OrderStatus } from "@/models/Order";
import {
  ORDER_STATUS_TRANSITIONS,
  STATUSES_REQUIRING_REASON,
} from "@/lib/order-status";

type Props = {
  orderId: string;
  currentStatus: OrderStatus;
};

const actionLabels: Partial<Record<OrderStatus, string>> = {
  confirmed: "Confirm Order",
  rejected: "Reject Order",
  cancelled: "Cancel Order",
  shipped: "Mark as Shipped",
  delivered: "Mark as Delivered",
  returned: "Approve Return",
  return_rejected: "Reject Return",
};

const confirmationRequired: OrderStatus[] = [
  "rejected",
  "cancelled",
  "returned",
  "return_rejected",
];

export default function OrderStatusActions({ orderId, currentStatus }: Props) {
  const router = useRouter();
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const nextStatuses = ORDER_STATUS_TRANSITIONS[currentStatus].filter(
    (status) => status !== "return_requested",
  );

  async function updateStatus(newStatus: OrderStatus) {
    const label = actionLabels[newStatus] || "Update Status";

    if (confirmationRequired.includes(newStatus)) {
      const confirmed = window.confirm(
        `Are you sure you want to ${label.toLowerCase()}? This action will update the order.`,
      );

      if (!confirmed) return;
    }

    let reason = "";

    if (STATUSES_REQUIRING_REASON.includes(newStatus)) {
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
      setUpdating(true);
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
        throw new Error(data.message || "Failed to update order status.");
      }

      setMessage("Order status updated successfully.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setUpdating(false);
    }
  }

  return (
    <section className="mb-6 rounded-xl border border-gray-800 bg-gray-900 p-5">
      <h2 className="mb-2 text-lg font-semibold">Manage Order Status</h2>

      <p className="mb-4 text-sm text-gray-400">
        Choose an available action to update this order.
      </p>

      {nextStatuses.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {nextStatuses.map((status) => {
            const isDangerous = [
              "rejected",
              "cancelled",
              "return_rejected",
            ].includes(status);

            return (
              <button
                key={status}
                type="button"
                disabled={updating}
                onClick={() => updateStatus(status)}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  isDangerous
                    ? "border border-red-700 bg-red-950/50 text-red-300 hover:bg-red-900"
                    : status === "returned"
                      ? "border border-green-700 bg-green-950/50 text-green-300 hover:bg-green-900"
                      : "bg-indigo-600 text-white hover:bg-indigo-500"
                }`}
              >
                {updating ? "Updating..." : actionLabels[status]}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="rounded-lg border border-gray-800 bg-gray-950 p-3 text-sm text-gray-400">
          No further status changes are available for this order.
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-lg border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {message && (
        <p className="mt-4 rounded-lg border border-green-800 bg-green-950/40 p-3 text-sm text-green-300">
          {message}
        </p>
      )}
    </section>
  );
}
