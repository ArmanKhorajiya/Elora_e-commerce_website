import { connection } from "next/server";
import { NextRequest, NextResponse } from "next/server";

import connectDB from "@/lib/mongodb";
import Review from "@/models/Review";
import { authenticateApiRequest } from "@/lib/auth/api-auth";

export async function GET(request: NextRequest) {
  await connection();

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

  try {
    await connectDB();

    const reviews = await Review.find()
      .populate("user", "name email")
      .populate("product", "name images price")
      .populate("order", "_id")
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
    console.error("Fetch admin reviews error:", error);

    return NextResponse.json(
      { message: "Failed to fetch reviews" },
      { status: 500 },
    );
  }
}
