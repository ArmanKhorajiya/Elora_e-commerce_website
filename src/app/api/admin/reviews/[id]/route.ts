import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { authenticateApiRequest } from "@/lib/auth/api-auth";
import { deleteReviewAndUpdateProduct } from "@/lib/services/review.service";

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
    await deleteReviewAndUpdateProduct(id);

    return NextResponse.json({
      message: "Review deleted and product rating updated successfully",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete review";

    if (message === "REVIEW_NOT_FOUND") {
      return NextResponse.json(
        { message: "Review not found" },
        { status: 404 },
      );
    }

    console.error("Admin delete review error:", error);

    return NextResponse.json(
      { message: "Failed to delete review" },
      { status: 500 },
    );
  }
}
