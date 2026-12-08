import { connection } from "next/server";
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Order, { type OrderStatus } from "@/models/Order";
import User from "@/models/User";
import { authenticateApiRequest } from "@/lib/auth/api-auth";

const allowedStatuses: OrderStatus[] = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
  "rejected",
  "return_requested",
  "returned",
  "return_rejected",
];

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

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
    const search = searchParams.get("search")?.trim() || "";

    const requestedStatuses =
      status && status !== "all"
        ? status.split(",").map((item) => item.trim())
        : [];

    if (
      requestedStatuses.some(
        (item) => !allowedStatuses.includes(item as OrderStatus),
      )
    ) {
      return NextResponse.json(
        { message: "Invalid order status" },
        { status: 400 },
      );
    }

    const conditions: Record<string, unknown>[] = [];

    if (requestedStatuses.length === 1) {
      conditions.push({ status: requestedStatuses[0] as OrderStatus });
    } else if (requestedStatuses.length > 1) {
      conditions.push({
        status: { $in: requestedStatuses as OrderStatus[] },
      });
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");

      const matchingUsers = await User.find({
        $or: [{ name: regex }, { email: regex }],
      })
        .select("_id")
        .lean();

      const searchConditions: Record<string, unknown>[] = [
        { orderNumber: regex },
        { "shippingAddress.fullName": regex },
        { "shippingAddress.phone": regex },
        { "shippingAddress.city": regex },
        { "shippingAddress.postalCode": regex },
        {
          user: {
            $in: matchingUsers.map((user) => user._id),
          },
        },
      ];

      if (mongoose.isValidObjectId(search)) {
        searchConditions.push({
          _id: new mongoose.Types.ObjectId(search),
        });
      }

      conditions.push({ $or: searchConditions });
    }

    const filter = conditions.length ? { $and: conditions } : {};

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
