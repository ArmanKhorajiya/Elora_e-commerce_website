import { connection, NextRequest, NextResponse } from "next/server";

import { authenticateApiRequest } from "@/lib/auth/api-auth";
import { getAdminDashboardStats } from "@/lib/services/stats.service";

export async function GET(request: NextRequest) {
  await connection();

  try {
    const auth = await authenticateApiRequest(request);

    if (auth.response) {
      return auth.response;
    }

    if (auth.user.role !== "admin") {
      return NextResponse.json(
        { message: "Admin access required" },
        { status: 403 },
      );
    }

    const stats = await getAdminDashboardStats();

    return NextResponse.json(stats, {
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("Admin dashboard stats error:", error);

    return NextResponse.json(
      { message: "Failed to fetch admin dashboard statistics" },
      { status: 500 },
    );
  }
}
