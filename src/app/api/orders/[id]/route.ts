import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Order, { type OrderStatus } from "@/models/Order";
import Product from "@/models/Product";
import { authenticateApiRequest } from "@/lib/auth/api-auth";
import {
  isOrderStatusTransitionAllowed,
  STATUSES_REQUIRING_REASON,
} from "@/lib/order-status";

const RETURN_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET: Fetch one order belonging to the logged-in user.
export async function GET(request: NextRequest, context: RouteContext) {
  const auth = await authenticateApiRequest(request);

  if ("response" in auth) {
    return auth.response;
  }

  const { id } = await context.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Invalid order ID" }, { status: 400 });
  }

  try {
    await connectDB();

    const order = await Order.findOne({
      _id: id,
      user: new mongoose.Types.ObjectId(auth.user.id),
    })
      .populate("items.product", "name price images")
      .lean();

    if (!order) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(
      { order },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    console.error("Get order details error:", error);

    return NextResponse.json(
      { message: "Failed to fetch order details" },
      { status: 500 },
    );
  }
}

// PATCH: Cancel an order or request a return.
export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await authenticateApiRequest(request);

  if ("response" in auth) {
    return auth.response;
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

  const requestedStatus = body.status;

  // Users may only cancel an eligible order or request a return.
  if (
    requestedStatus !== "cancelled" &&
    requestedStatus !== "return_requested"
  ) {
    return NextResponse.json(
      { message: "Users cannot set this order status" },
      { status: 403 },
    );
  }

  const status = requestedStatus as OrderStatus;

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
  }

  try {
    await connectDB();

    const session = await mongoose.startSession();

    let updatedOrder = null;

    try {
      await session.withTransaction(async () => {
        const userId = new mongoose.Types.ObjectId(auth.user.id);

        const order = await Order.findOne({
          _id: id,
          user: userId,
        }).session(session);

        if (!order) {
          throw new Error("ORDER_NOT_FOUND");
        }

        if (!isOrderStatusTransitionAllowed(order.status, status)) {
          throw new Error(`INVALID_TRANSITION:${order.status}:${status}`);
        }

        if (status === "return_requested") {
          const deliveredAt =
            order.deliveredAt ??
            order.statusHistory.find((entry) => entry.status === "delivered")
              ?.changedAt;

          if (!deliveredAt) {
            throw new Error("DELIVERY_DATE_UNAVAILABLE");
          }

          const returnDeadline =
            new Date(deliveredAt).getTime() + RETURN_WINDOW_MS;

          if (Date.now() > returnDeadline) {
            throw new Error("RETURN_WINDOW_EXPIRED");
          }
        }

        const changedAt = new Date();

        // The previous status must still match when the update is applied.
        const result = await Order.findOneAndUpdate(
          {
            _id: id,
            user: userId,
            status: order.status,
          },
          {
            $set: {
              status,
            },
            $push: {
              statusHistory: {
                status,
                changedBy: userId,
                role: "user",
                note: reason,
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

        // Restore stock only when the cancellation update succeeds.
        if (status === "cancelled") {
          for (const item of order.items) {
            await Product.updateOne(
              { _id: item.product },
              { $inc: { stock: item.quantity } },
              { session },
            );
          }
        }

        updatedOrder = result;
      });
    } finally {
      await session.endSession();
    }

    return NextResponse.json({
      message:
        status === "cancelled"
          ? "Order cancelled successfully"
          : "Return requested successfully",
      order: updatedOrder,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update order";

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

    if (message === "DELIVERY_DATE_UNAVAILABLE") {
      return NextResponse.json(
        { message: "Delivery date is unavailable for this order" },
        { status: 400 },
      );
    }

    if (message === "RETURN_WINDOW_EXPIRED") {
      return NextResponse.json(
        { message: "The 7-day return period for this order has expired" },
        { status: 400 },
      );
    }

    console.error("User order update error:", error);

    return NextResponse.json(
      { message: "Failed to update order" },
      { status: 500 },
    );
  }
}
