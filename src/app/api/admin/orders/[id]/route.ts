import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Order, { type OrderStatus } from "@/models/Order";
import Product from "@/models/Product";
import { authenticateApiRequest } from "@/lib/auth/api-auth";

const allowedStatuses: OrderStatus[] = [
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

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["shipped", "rejected", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
  rejected: [],
  return_requested: ["returned", "return_rejected"],
  returned: [],
  return_rejected: [],
};

const statusesRequiringReason: OrderStatus[] = [
  "cancelled",
  "rejected",
  "returned",
  "return_rejected",
];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await authenticateApiRequest(request);

  if ("response" in auth) {
    return auth.response;
  }

  if (auth.user.role !== "admin") {
    return NextResponse.json(
      { message: "Admin access required" },
      { status: 403 },
    );
  }

  const { id } = await context.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Invalid order ID" }, { status: 400 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || !("status" in body)) {
    return NextResponse.json(
      { message: "Order status is required" },
      { status: 400 },
    );
  }

  const newStatus = body.status;

  if (
    typeof newStatus !== "string" ||
    !allowedStatuses.includes(newStatus as OrderStatus)
  ) {
    return NextResponse.json(
      { message: "Invalid order status" },
      { status: 400 },
    );
  }

  const status = newStatus as OrderStatus;

  const reason =
    "reason" in body && typeof body.reason === "string"
      ? body.reason.trim()
      : "";

  if (statusesRequiringReason.includes(status)) {
    if (reason.length < 3 || reason.length > 500) {
      return NextResponse.json(
        {
          message: "Please provide a reason between 3 and 500 characters",
        },
        { status: 400 },
      );
    }
  } else if (reason.length > 500) {
    return NextResponse.json(
      { message: "Reason cannot exceed 500 characters" },
      { status: 400 },
    );
  }

  try {
    await connectDB();

    const session = await mongoose.startSession();

    let updatedOrder = null;

    try {
      await session.withTransaction(async () => {
        const order = await Order.findById(id).session(session);

        if (!order) {
          throw new Error("Order not found");
        }

        const validNextStatuses = allowedTransitions[order.status];

        if (!validNextStatuses.includes(status)) {
          throw new Error(
            `Cannot change order status from ${order.status} to ${status}`,
          );
        }

        // Restore stock when an order is cancelled or rejected.
        if (status === "cancelled" || status === "rejected") {
          for (const item of order.items) {
            await Product.updateOne(
              { _id: item.product },
              { $inc: { stock: item.quantity } },
              { session },
            );
          }
        }

        // Restore stock when a return is approved.
        if (status === "returned") {
          for (const item of order.items) {
            await Product.updateOne(
              { _id: item.product },
              { $inc: { stock: item.quantity } },
              { session },
            );
          }
        }

        order.status = status;

        if (status === "delivered") {
          order.deliveredAt = new Date();
        }

        // Record who changed the status and the reason, if provided.
        order.statusHistory.push({
          status,
          changedBy: new mongoose.Types.ObjectId(auth.user.id),
          role: "admin",
          ...(reason ? { note: reason } : {}),
          changedAt: new Date(),
        });

        await order.save({ session });

        updatedOrder = order;
      });
    } finally {
      await session.endSession();
    }

    return NextResponse.json({
      message: "Order status updated successfully",
      order: updatedOrder,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update order status";

    if (message === "Order not found") {
      return NextResponse.json({ message }, { status: 404 });
    }

    if (message.startsWith("Cannot change order status")) {
      return NextResponse.json({ message }, { status: 400 });
    }

    console.error("Admin update order status error:", error);

    return NextResponse.json(
      { message: "Failed to update order status" },
      { status: 500 },
    );
  }
}
