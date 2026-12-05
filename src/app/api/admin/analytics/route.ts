import { connection } from "next/server";
import { NextRequest, NextResponse } from "next/server";

import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import { authenticateApiRequest } from "@/lib/auth/api-auth";

type Period = "daily" | "weekly" | "monthly" | "quarterly" | "yearly";

function getStartDate(period: Period): Date {
  const now = new Date();
  const start = new Date(now);

  switch (period) {
    case "daily":
      start.setHours(0, 0, 0, 0);
      break;

    case "weekly": {
      start.setHours(0, 0, 0, 0);
      const day = start.getDay();
      const daysSinceMonday = (day + 6) % 7;
      start.setDate(start.getDate() - daysSinceMonday);
      break;
    }

    case "monthly":
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      break;

    case "quarterly": {
      const quarterStartMonth = Math.floor(start.getMonth() / 3) * 3;
      start.setMonth(quarterStartMonth, 1);
      start.setHours(0, 0, 0, 0);
      break;
    }

    case "yearly":
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      break;
  }

  return start;
}

export async function GET(request: NextRequest) {
  // Ensure request-specific work happens at request time.
  // Keep this outside try/catch so Next.js can handle prerendering signals.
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

    const validPeriods: Period[] = [
      "daily",
      "weekly",
      "monthly",
      "quarterly",
      "yearly",
    ];

    if (!validPeriods.includes(periodParam as Period)) {
      return NextResponse.json({ message: "Invalid period" }, { status: 400 });
    }

    const period = periodParam as Period;

    await connectDB();

    const startDate = getStartDate(period);

    const result = await Order.aggregate([
      {
        $match: {
          status: "delivered",
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
          totalOrders: { $sum: 1 },
          totalItemsSold: {
            $sum: {
              $sum: "$items.quantity",
            },
          },
        },
      },
    ]);

    const analytics = result[0] || {
      totalRevenue: 0,
      totalOrders: 0,
      totalItemsSold: 0,
    };

    return NextResponse.json({
      period,
      startDate,
      totalRevenue: analytics.totalRevenue,
      totalOrders: analytics.totalOrders,
      totalItemsSold: analytics.totalItemsSold,
    });
  } catch (error) {
    console.error("Admin analytics error:", error);

    return NextResponse.json(
      { message: "Failed to fetch analytics" },
      { status: 500 },
    );
  }
}
