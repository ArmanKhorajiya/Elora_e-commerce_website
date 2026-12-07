import { NextRequest, NextResponse } from "next/server";

import { authenticateApiRequest } from "@/lib/auth/api-auth";
import {
  createOrderFromItems,
  getUserOrders,
} from "@/lib/services/order.service";
import { createOrderSchema } from "@/lib/validations/order";

function getOrderError(error: unknown) {
  const message =
    error instanceof Error ? error.message : "Failed to create order";

  if (message === "PRODUCT_UNAVAILABLE") {
    return "One or more products are unavailable";
  }

  if (message === "PRODUCT_NOT_FOUND") {
    return "Product not found";
  }

  if (message === "STOCK_CHANGED") {
    return "Stock changed during checkout. Please try again.";
  }

  if (message.startsWith("INSUFFICIENT_STOCK:")) {
    return `Insufficient stock for ${message.split(":")[1]}`;
  }

  if (message.startsWith("VARIANT_REQUIRED:")) {
    return `Please select a variant for ${message.split(":")[1]}`;
  }

  if (message.startsWith("INVALID_VARIANT:")) {
    return `Invalid variant selected for ${message.split(":")[1]}`;
  }

  if (message.startsWith("VARIANT_NOT_ALLOWED:")) {
    return `${message.split(":")[1]} does not have selectable variants`;
  }

  return "Failed to create order";
}

function isExpectedOrderError(message: string) {
  return (
    message === "PRODUCT_UNAVAILABLE" ||
    message === "PRODUCT_NOT_FOUND" ||
    message === "STOCK_CHANGED" ||
    message.startsWith("INSUFFICIENT_STOCK:") ||
    message.startsWith("VARIANT_REQUIRED:") ||
    message.startsWith("INVALID_VARIANT:") ||
    message.startsWith("VARIANT_NOT_ALLOWED:")
  );
}

// POST: Create a new order.
export async function POST(request: NextRequest) {
  const auth = await authenticateApiRequest(request);

  if ("response" in auth) {
    return auth.response;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const validation = createOrderSchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
      {
        message: "Invalid order details",
        errors: validation.error.flatten(),
      },
      { status: 400 },
    );
  }

  try {
    const order = await createOrderFromItems(auth.user.id, validation.data);

    return NextResponse.json(
      {
        message: "Order placed successfully",
        order,
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    const rawMessage =
      error instanceof Error ? error.message : "Failed to create order";

    console.error("Create order API error:", error);

    return NextResponse.json(
      { message: getOrderError(error) },
      { status: isExpectedOrderError(rawMessage) ? 400 : 500 },
    );
  }
}

// GET: Fetch logged-in user's order history.
export async function GET(request: NextRequest) {
  const auth = await authenticateApiRequest(request);

  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { searchParams } = new URL(request.url);

    const page = Math.max(1, Number(searchParams.get("page")) || 1);

    const limit = Math.min(
      20,
      Math.max(1, Number(searchParams.get("limit")) || 10),
    );

    const result = await getUserOrders(auth.user.id, page, limit);

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("Get orders error:", error);

    return NextResponse.json(
      { message: "Failed to fetch orders" },
      { status: 500 },
    );
  }
}
