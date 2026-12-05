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

export async function PUT(request: NextRequest) {
  await connection();

  const auth = await authenticateApiRequest(request);

  if (auth.response) {
    return auth.response;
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
      auth.user.id,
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
