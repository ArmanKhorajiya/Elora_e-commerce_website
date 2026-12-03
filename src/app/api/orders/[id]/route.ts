import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { authenticateApiRequest } from "@/lib/auth/api-auth";

const RETURN_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

type UpdateStatus = "cancelled" | "return_requested";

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

  const status = body.status;

  if (status !== "cancelled" && status !== "return_requested") {
    return NextResponse.json(
      { message: "Invalid order status request" },
      { status: 400 },
    );
  }

  const reason =
    "reason" in body && typeof body.reason === "string"
      ? body.reason.trim()
      : "";

  if (reason.length < 3 || reason.length > 500) {
    return NextResponse.json(
      {
        message: "Please provide a reason between 3 and 500 characters",
      },
      { status: 400 },
    );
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
          throw new Error("Order not found");
        }

        if (status === "cancelled") {
          if (!["pending", "confirmed"].includes(order.status)) {
            throw new Error(
              "Only pending or confirmed orders can be cancelled",
            );
          }

          // Restore stock when the user cancels an order.
          for (const item of order.items) {
            await Product.updateOne(
              { _id: item.product },
              { $inc: { stock: item.quantity } },
              { session },
            );
          }
        }

        if (status === "return_requested") {
          if (order.status !== "delivered") {
            throw new Error("Only delivered orders can be returned");
          }

          const deliveredAt =
            order.deliveredAt ??
            order.statusHistory.find((entry) => entry.status === "delivered")
              ?.changedAt;

          if (!deliveredAt) {
            throw new Error("Delivery date is unavailable for this order");
          }

          const returnDeadline =
            new Date(deliveredAt).getTime() + RETURN_WINDOW_MS;

          if (Date.now() > returnDeadline) {
            throw new Error(
              "The 7-day return period for this order has expired",
            );
          }
        }

        order.status = status as UpdateStatus;

        order.statusHistory.push({
          status,
          changedBy: new mongoose.Types.ObjectId(auth.user.id),
          role: "user",
          note: reason,
          changedAt: new Date(),
        });

        await order.save({ session });

        updatedOrder = order;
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

    if (message === "Order not found") {
      return NextResponse.json({ message }, { status: 404 });
    }

    if (
      message.includes("Only ") ||
      message.includes("return period") ||
      message.includes("Delivery date")
    ) {
      return NextResponse.json({ message }, { status: 400 });
    }

    console.error("User order update error:", error);

    return NextResponse.json(
      { message: "Failed to update order" },
      { status: 500 },
    );
  }
}
