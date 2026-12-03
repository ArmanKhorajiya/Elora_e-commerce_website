import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Review from "@/models/Review";
import { authenticateApiRequest } from "@/lib/auth/api-auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET: Fetch the logged-in user's reviews for one order.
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
      .select("_id")
      .lean();

    if (!order) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    const reviews = await Review.find({
      order: order._id,
      user: new mongoose.Types.ObjectId(auth.user.id),
    })
      .populate("product", "name")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      { reviews },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    console.error("Fetch order reviews error:", error);

    return NextResponse.json(
      { message: "Failed to fetch reviews" },
      { status: 500 },
    );
  }
}

// POST: Submit a review for a product in a delivered order.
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
    await connectDB();

    const session = await mongoose.startSession();
    let createdReview = null;

    try {
      await session.withTransaction(async () => {
        const userId = new mongoose.Types.ObjectId(auth.user.id);
        const productObjectId = new mongoose.Types.ObjectId(productId);

        const order = await Order.findOne({
          _id: orderId,
          user: userId,
        }).session(session);

        if (!order) {
          throw new Error("Order not found");
        }

        if (order.status !== "delivered") {
          throw new Error(
            "You can review products only after the order is delivered",
          );
        }

        const productBelongsToOrder = order.items.some(
          (item) => item.product.toString() === productId,
        );

        if (!productBelongsToOrder) {
          throw new Error("This product does not belong to the selected order");
        }

        const existingReview = await Review.findOne({
          user: userId,
          product: productObjectId,
          order: order._id,
        }).session(session);

        if (existingReview) {
          throw new Error(
            "You have already reviewed this product for this order",
          );
        }

        const [review] = await Review.create(
          [
            {
              user: userId,
              product: productObjectId,
              order: order._id,
              rating,
              comment,
              isVerifiedPurchase: true,
            },
          ],
          { session },
        );

        const ratingStats = await Review.aggregate([
          { $match: { product: productObjectId } },
          {
            $group: {
              _id: null,
              averageRating: { $avg: "$rating" },
              totalReviews: { $sum: 1 },
            },
          },
        ]).session(session);

        await Product.updateOne(
          { _id: productObjectId },
          {
            $set: {
              rating:
                Math.round((ratingStats[0]?.averageRating ?? 0) * 10) / 10,
              numReviews: ratingStats[0]?.totalReviews ?? 0,
            },
          },
          { session },
        );

        createdReview = review;
      });
    } finally {
      await session.endSession();
    }

    return NextResponse.json(
      {
        message: "Review submitted successfully",
        review: createdReview,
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

    if (message === "Order not found") {
      return NextResponse.json({ message }, { status: 404 });
    }

    if (
      message.includes("only after") ||
      message.includes("does not belong") ||
      message.includes("already reviewed")
    ) {
      return NextResponse.json({ message }, { status: 400 });
    }

    console.error("Submit review error:", error);

    return NextResponse.json(
      { message: "Failed to submit review" },
      { status: 500 },
    );
  }
}
