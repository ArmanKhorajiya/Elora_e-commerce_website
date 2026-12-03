import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import Review from "@/models/Review";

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
    await connectDB();

    const product = await Product.findOne({
      _id: id,
      isActive: true,
    })
      .select("_id")
      .lean();

    if (!product) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 },
      );
    }

    const reviews = await Review.find({ product: id })
      .populate("user", "name")
      .select("rating comment isVerifiedPurchase createdAt user")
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
    console.error("Fetch product reviews error:", error);

    return NextResponse.json(
      { message: "Failed to fetch product reviews" },
      { status: 500 },
    );
  }
}
