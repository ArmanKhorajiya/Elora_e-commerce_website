import { connection } from "next/server";
import { NextRequest, NextResponse } from "next/server";

import connectDB from "@/lib/mongodb";
import { authenticateApiRequest } from "@/lib/auth/api-auth";
import User from "@/models/User";

export async function GET(request: NextRequest) {
  await connection();

  const auth = await authenticateApiRequest(request);

  if (auth.response) {
    return auth.response;
  }

  try {
    await connectDB();

    const user = await User.findById(auth.user.id)
      .select("name email role createdAt")
      .lean();

    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    return NextResponse.json(
      {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        },
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    console.error("Get current user error:", error);

    return NextResponse.json(
      { message: "Failed to get current user" },
      { status: 500 },
    );
  }
}
