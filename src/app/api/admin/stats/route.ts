import { connection, NextRequest, NextResponse } from "next/server";

import { authenticateApiRequest } from "@/lib/auth/api-auth";
import { getAdminAnalytics } from "@/lib/services/stats.service";
import type { AnalyticsPeriod } from "@/lib/date-ranges";

const validPeriods: AnalyticsPeriod[] = [
  "daily",
  "weekly",
  "monthly",
  "quarterly",
  "yearly",
];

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

    const periodParam = request.nextUrl.searchParams.get("period") || "monthly";

    if (!validPeriods.includes(periodParam as AnalyticsPeriod)) {
      return NextResponse.json({ message: "Invalid period" }, { status: 400 });
    }

    const stats = await getAdminAnalytics(periodParam as AnalyticsPeriod);

    return NextResponse.json(stats, {
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("Admin stats error:", error);

    return NextResponse.json(
      { message: "Failed to fetch admin stats" },
      { status: 500 },
    );
  }
}
