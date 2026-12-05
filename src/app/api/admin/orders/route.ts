import { connection } from "next/server";
import { NextRequest, NextResponse } from "next/server";

import connectDB from "@/lib/mongodb";
import Order, { type OrderStatus } from "@/models/Order";
import { authenticateApiRequest } from "@/lib/auth/api-auth";

const allowedStatuses = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
] as const;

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

    const { searchParams } = new URL(request.url);

    const page = Math.max(1, Number(searchParams.get("page")) || 1);

    const limit = Math.min(
      50,
      Math.max(1, Number(searchParams.get("limit")) || 10),
    );

    const skip = (page - 1) * limit;
    const status = searchParams.get("status");

    if (
      status &&
      !allowedStatuses.includes(status as (typeof allowedStatuses)[number])
    ) {
      return NextResponse.json(
        { message: "Invalid order status" },
        { status: 400 },
      );
    }

    const filter = status ? { status: status as OrderStatus } : {};

    const [orders, totalOrders] = await Promise.all([
      Order.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Order.countDocuments(filter),
    ]);

    return NextResponse.json({
      orders,
      pagination: {
        page,
        limit,
        totalOrders,
        totalPages: Math.ceil(totalOrders / limit),
      },
    });
  } catch (error) {
    console.error("Admin get orders error:", error);

    return NextResponse.json(
      { message: "Failed to fetch orders" },
      { status: 500 },
    );
  }
}
