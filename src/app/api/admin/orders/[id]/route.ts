import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { authenticateApiRequest } from "@/lib/auth/api-auth";
import { updateAdminOrderStatus } from "@/lib/services/order.service";
import type { OrderStatus } from "@/models/Order";
import { ORDER_STATUSES, STATUSES_REQUIRING_REASON } from "@/lib/order-status";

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
    const order = await updateAdminOrderStatus(
      id,
      auth.user.id,
      status,
      reason,
    );

    return NextResponse.json({
      message: "Order status updated successfully",
      order,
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
