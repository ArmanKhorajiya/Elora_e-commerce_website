import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { authenticateApiRequest } from "@/lib/auth/api-auth";
import {
  getUserOrderById,
  updateUserOrderStatus,
} from "@/lib/services/order.service";
import { STATUSES_REQUIRING_REASON } from "@/lib/order-status";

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
    const order = await getUserOrderById(id, auth.user.id);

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

  if (
    requestedStatus !== "cancelled" &&
    requestedStatus !== "return_requested"
  ) {
    return NextResponse.json(
      { message: "Users cannot set this order status" },
      { status: 403 },
    );
  }

  const status = requestedStatus;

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
    const order = await updateUserOrderStatus(id, auth.user.id, status, reason);

    return NextResponse.json({
      message:
        status === "cancelled"
          ? "Order cancelled successfully"
          : "Return requested successfully",
      order,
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
