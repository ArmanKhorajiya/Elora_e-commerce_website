import type { OrderStatus } from "@/models/Order";

export const ORDER_STATUSES: OrderStatus[] = [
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

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["shipped", "rejected", "cancelled"],
  shipped: ["delivered"],
  delivered: ["return_requested"],
  cancelled: [],
  rejected: [],
  return_requested: ["returned", "return_rejected"],
  returned: [],
  return_rejected: [],
};

export const STATUSES_REQUIRING_REASON: OrderStatus[] = [
  "cancelled",
  "rejected",
  "return_requested",
  "returned",
  "return_rejected",
];

export function isOrderStatusTransitionAllowed(
  currentStatus: OrderStatus,
  nextStatus: OrderStatus,
): boolean {
  return ORDER_STATUS_TRANSITIONS[currentStatus].includes(nextStatus);
}
