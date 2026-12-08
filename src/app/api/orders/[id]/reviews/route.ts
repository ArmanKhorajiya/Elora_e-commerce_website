import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { authenticateApiRequest } from "@/lib/auth/api-auth";
import {
  createOrderReview,
  getOrderReviews,
} from "@/lib/services/review.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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
    const reviews = await getOrderReviews(id, auth.user.id);

    return NextResponse.json(
      { reviews },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "ORDER_NOT_FOUND") {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    console.error("Fetch order reviews error:", error);

    return NextResponse.json(
      { message: "Failed to fetch reviews" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const auth = await authenticateApiRequest(request);

  if ("response" in auth) {
    return auth.response;
  }

  const { id: orderId } = await context.params;

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return NextResponse.json({ message: "Invalid order ID" }, { status: 400 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { message: "Invalid review data" },
      { status: 400 },
    );
  }

  const data = body as Record<string, unknown>;
  const productId = data.productId;
  const rating = data.rating;
  const comment = typeof data.comment === "string" ? data.comment.trim() : "";

  if (
    typeof productId !== "string" ||
    !mongoose.Types.ObjectId.isValid(productId)
  ) {
    return NextResponse.json(
      { message: "Valid product ID is required" },
      { status: 400 },
    );
  }

  if (
    typeof rating !== "number" ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    return NextResponse.json(
      { message: "Rating must be a whole number between 1 and 5" },
      { status: 400 },
    );
  }

  if (comment.length < 3 || comment.length > 1000) {
    return NextResponse.json(
      { message: "Review comment must be between 3 and 1000 characters" },
      { status: 400 },
    );
  }

  try {
    const review = await createOrderReview({
      orderId,
      userId: auth.user.id,
      productId,
      rating,
      comment,
    });

    return NextResponse.json(
      {
        message: "Review submitted successfully",
        review,
      },
      { status: 201 },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to submit review";

    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json(
        { message: "You have already reviewed this product for this order" },
        { status: 409 },
      );
    }

    if (message === "ORDER_NOT_FOUND") {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    const validationMessages: Record<string, string> = {
      ORDER_NOT_DELIVERED:
        "You can review products only after the order is delivered",
      PRODUCT_NOT_IN_ORDER:
        "This product does not belong to the selected order",
      REVIEW_ALREADY_EXISTS:
        "You have already reviewed this product for this order",
    };

    if (validationMessages[message]) {
      return NextResponse.json(
        { message: validationMessages[message] },
        { status: 400 },
      );
    }

    console.error("Submit review error:", error);

    return NextResponse.json(
      { message: "Failed to submit review" },
      { status: 500 },
    );
  }
}
