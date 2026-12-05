import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Order, { type OrderStatus } from "@/models/Order";
import Product from "@/models/Product";
import RevenueEntry from "@/models/RevenueEntry";
import { authenticateApiRequest } from "@/lib/auth/api-auth";
import {
  ORDER_STATUSES,
  STATUSES_REQUIRING_REASON,
  isOrderStatusTransitionAllowed,
} from "@/lib/order-status";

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
    !ORDER_STATUSES.includes(newStatus as OrderStatus)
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

  if (STATUSES_REQUIRING_REASON.includes(status)) {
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
          throw new Error("ORDER_NOT_FOUND");
        }

        if (!isOrderStatusTransitionAllowed(order.status, status)) {
          throw new Error(`INVALID_TRANSITION:${order.status}:${status}`);
        }

        const changedAt = new Date();

        // Only update if the order still has the status we checked.
        const result = await Order.findOneAndUpdate(
          {
            _id: id,
            status: order.status,
          },
          {
            $set: {
              status,
              ...(status === "delivered" ? { deliveredAt: changedAt } : {}),
            },
            $push: {
              statusHistory: {
                status,
                changedBy: new mongoose.Types.ObjectId(auth.user.id),
                role: "admin",
                ...(reason ? { note: reason } : {}),
                changedAt,
              },
            },
          },
          {
            new: true,
            session,
            runValidators: true,
          },
        );

        if (!result) {
          throw new Error("ORDER_STATUS_CONFLICT");
        }

        // Restore stock only after the status update succeeds.
        if (
          status === "cancelled" ||
          status === "rejected" ||
          status === "returned"
        ) {
          for (const item of order.items) {
            await Product.updateOne(
              { _id: item.product },
              { $inc: { stock: item.quantity } },
              { session },
            );
          }
        }

        // Record revenue only when an order is delivered.
        if (status === "delivered") {
          await RevenueEntry.create(
            [
              {
                order: order._id,
                type: "SALE",
                amount: order.totalAmount,
              },
            ],
            { session },
          );
        }

        // Record a negative revenue entry when a return is approved.
        if (status === "returned") {
          await RevenueEntry.create(
            [
              {
                order: order._id,
                type: "REFUND",
                amount: -order.totalAmount,
              },
            ],
            { session },
          );
        }

        updatedOrder = result;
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

    if (message === "ORDER_NOT_FOUND") {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    if (message === "ORDER_STATUS_CONFLICT") {
      return NextResponse.json(
        {
          message:
            "This order was updated by another request. Refresh and try again.",
        },
        { status: 409 },
      );
    }

    if (message.startsWith("INVALID_TRANSITION:")) {
      const [, currentStatus, nextStatus] = message.split(":");

      return NextResponse.json(
        {
          message: `Cannot change order status from ${currentStatus} to ${nextStatus}`,
        },
        { status: 409 },
      );
    }

    console.error("Admin update order status error:", error);

    return NextResponse.json(
      { message: "Failed to update order status" },
      { status: 500 },
    );
  }
}
