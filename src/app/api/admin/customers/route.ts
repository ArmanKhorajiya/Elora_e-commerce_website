import { connection, NextRequest, NextResponse } from "next/server";

import { authenticateApiRequest } from "@/lib/auth/api-auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";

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

    const page = Math.max(
      1,
      Number(request.nextUrl.searchParams.get("page")) || 1,
    );

    const limit = Math.min(
      50,
      Math.max(1, Number(request.nextUrl.searchParams.get("limit")) || 10),
    );

    const search = request.nextUrl.searchParams.get("search")?.trim() || "";

    const filter: Record<string, unknown> = { role: "user" };

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");

      filter.$or = [{ name: regex }, { email: regex }];
    }

    const [customers, totalCustomers] = await Promise.all([
      User.find(filter)
        .select("_id name email createdAt")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),
    ]);

    return NextResponse.json({
      customers: customers.map((customer) => ({
        id: customer._id.toString(),
        name: customer.name,
        email: customer.email,
        createdAt: customer.createdAt,
      })),
      pagination: {
        page,
        limit,
        totalCustomers,
        totalPages: Math.ceil(totalCustomers / limit),
      },
    });
  } catch (error) {
    console.error("Admin customers error:", error);

    return NextResponse.json(
      { message: "Failed to fetch customers" },
      { status: 500 },
    );
  }
}
