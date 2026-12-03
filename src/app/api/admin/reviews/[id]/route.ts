import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Review from "@/models/Review";
import Product from "@/models/Product";
import { authenticateApiRequest } from "@/lib/auth/api-auth";

export async function DELETE(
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
    return NextResponse.json({ message: "Invalid review ID" }, { status: 400 });
  }

  try {
    await connectDB();

    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        const review = await Review.findById(id).session(session);

        if (!review) {
          throw new Error("Review not found");
        }

        const productId = review.product;

        await Review.deleteOne({ _id: review._id }, { session });

        const result = await Review.aggregate([
          {
            $match: {
              product: productId,
            },
          },
          {
            $group: {
              _id: null,
              averageRating: { $avg: "$rating" },
              totalReviews: { $sum: 1 },
            },
          },
        ]).session(session);

        const averageRating =
          result.length > 0 ? Math.round(result[0].averageRating * 10) / 10 : 0;

        const totalReviews = result.length > 0 ? result[0].totalReviews : 0;

        await Product.updateOne(
          { _id: productId },
          {
            $set: {
              rating: averageRating,
              numReviews: totalReviews,
            },
          },
          { session },
        );
      });
    } finally {
      await session.endSession();
    }

    return NextResponse.json({
      message: "Review deleted and product rating updated successfully",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete review";

    if (message === "Review not found") {
      return NextResponse.json({ message }, { status: 404 });
    }

    console.error("Admin delete review error:", error);

    return NextResponse.json(
      { message: "Failed to delete review" },
      { status: 500 },
    );
  }
}
