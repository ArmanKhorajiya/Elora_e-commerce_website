import mongoose from "mongoose";
import { connection, NextResponse, type NextRequest } from "next/server";

import { auth } from "@/lib/auth";
import connectDB from "@/lib/mongodb";
import { authenticateApiRequest } from "@/lib/auth/api-auth";
import User from "@/models/User";

export async function GET() {
  await connection();

  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { message: "Authentication required" },
        { status: 401 },
      );
    }

    if (!mongoose.isValidObjectId(userId)) {
      return NextResponse.json(
        { message: "Invalid or expired session" },
        { status: 401 },
      );
    }

    await connectDB();

    // Fetch profile details and password existence.
    // Never expose the actual password hash to the frontend.
    const user = await User.findById(userId)
      .select("name email role createdAt +password")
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
          hasPassword: Boolean(user.password),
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

export async function PUT(request: NextRequest) {
  await connection();

  const authResult = await authenticateApiRequest(request);

  if (authResult.response) {
    return authResult.response;
  }

  try {
    const body = await request.json();
    const name = body?.name;

    if (typeof name !== "string") {
      return NextResponse.json(
        { message: "Name is required" },
        { status: 400 },
      );
    }

    const trimmedName = name.trim();

    if (trimmedName.length < 2 || trimmedName.length > 50) {
      return NextResponse.json(
        { message: "Name must be between 2 and 50 characters" },
        { status: 400 },
      );
    }

    await connectDB();

    const user = await User.findByIdAndUpdate(
      authResult.user.id,
      { $set: { name: trimmedName } },
      { new: true, runValidators: true },
    ).select("name email role createdAt");

    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    return NextResponse.json(
      {
        message: "Profile updated successfully",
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
    console.error("Update profile error:", error);

    return NextResponse.json(
      { message: "Failed to update profile" },
      { status: 500 },
    );
  }
}
