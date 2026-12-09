import mongoose from "mongoose";
import { connection, NextRequest, NextResponse } from "next/server";

import { authenticateApiRequest } from "@/lib/auth/api-auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  await connection();

  const auth = await authenticateApiRequest(request);

  if ("response" in auth) return auth.response;

  if (auth.user.role !== "admin") {
    return NextResponse.json(
      { message: "Admin access required" },
      { status: 403 },
    );
  }

  try {
    const { id } = await context.params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ message: "Invalid user ID" }, { status: 400 });
    }

    if (id === auth.user.id) {
      return NextResponse.json(
        { message: "You cannot delete your own admin account" },
        { status: 400 },
      );
    }

    await connectDB();

    const user = await User.findById(id).select("_id role");

    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    if (user.role === "admin") {
      return NextResponse.json(
        { message: "Admin accounts cannot be deleted from this action" },
        { status: 403 },
      );
    }

    await User.deleteOne({ _id: id, role: "user" });

    return NextResponse.json({
      message: "User account deleted successfully",
    });
  } catch (error) {
    console.error("Admin delete user error:", error);

    return NextResponse.json(
      { message: "Failed to delete user" },
      { status: 500 },
    );
  }
}
