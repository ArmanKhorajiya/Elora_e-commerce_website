import { connection, NextRequest, NextResponse } from "next/server";

import { authenticateApiRequest } from "@/lib/auth/api-auth";
import { getAdminReviews } from "@/lib/services/review.service";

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
    const reviews = await getAdminReviews();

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
