import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { getProductReviews } from "@/lib/services/review.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json(
      { message: "Invalid product ID" },
      { status: 400 },
    );
  }

  try {
    const reviews = await getProductReviews(id);

    return NextResponse.json(
      { reviews },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 },
      );
    }

    console.error("Fetch product reviews error:", error);

    return NextResponse.json(
      { message: "Failed to fetch product reviews" },
      { status: 500 },
    );
  }
}
