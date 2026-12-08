import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { getCurrentUser } from "@/lib/auth/get-user";
import {
  getUserCart,
  synchronizeUserCart,
  type CartMode,
  type IncomingCartItem,
} from "@/lib/services/cart.service";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please login to access your cart." },
        { status: 401 },
      );
    }

    const cartItems = await getUserCart(user.id);

    return NextResponse.json({ cartItems });
  } catch (error) {
    console.error("Get cart error:", error);

    return NextResponse.json(
      { message: "Unable to fetch your cart." },
      { status: 500 },
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please login to update your cart." },
        { status: 401 },
      );
    }

    const body: unknown = await request.json().catch(() => null);

    if (
      !isRecord(body) ||
      (body.mode !== "merge" && body.mode !== "replace") ||
      !Array.isArray(body.items)
    ) {
      return NextResponse.json(
        { message: "Invalid cart data." },
        { status: 400 },
      );
    }

    const mode = body.mode as CartMode;
    const incomingItems: IncomingCartItem[] = [];

    for (const item of body.items) {
      if (
        !isRecord(item) ||
        typeof item.productId !== "string" ||
        !mongoose.isValidObjectId(item.productId) ||
        (item.variant !== undefined && typeof item.variant !== "string") ||
        typeof item.quantity !== "number" ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return NextResponse.json(
          { message: "Invalid cart item." },
          { status: 400 },
        );
      }

      incomingItems.push({
        productId: item.productId,
        variant: typeof item.variant === "string" ? item.variant.trim() : "",
        quantity: item.quantity,
      });
    }

    const cartItems = await synchronizeUserCart(user.id, mode, incomingItems);

    return NextResponse.json({
      message: "Cart synchronized successfully.",
      cartItems,
    });
  } catch (error) {
    console.error("Update cart error:", error);

    return NextResponse.json(
      { message: "Unable to update your cart." },
      { status: 500 },
    );
  }
}
