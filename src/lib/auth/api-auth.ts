import mongoose from "mongoose";
import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/lib/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";

type AuthenticatedUser = {
  id: string;
  role: "user" | "admin";
};

type ApiAuthResult =
  | {
      user: AuthenticatedUser;
      response?: never;
    }
  | {
      user?: never;
      response: NextResponse;
    };

export async function authenticateApiRequest(
  _request: NextRequest,
): Promise<ApiAuthResult> {
  void _request;
  try {
    // Get the authenticated Auth.js session.
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return {
        response: NextResponse.json(
          { message: "Authentication required" },
          { status: 401 },
        ),
      };
    }

    // Validate the MongoDB user ID.
    if (!mongoose.isValidObjectId(userId)) {
      return {
        response: NextResponse.json(
          { message: "Invalid or expired session" },
          { status: 401 },
        ),
      };
    }

    // Verify that the user still exists in the database.
    // Always use the current database role, not the session role.
    await connectDB();

    const user = await User.findById(userId).select("_id role").lean();

    if (!user) {
      return {
        response: NextResponse.json(
          { message: "User not found" },
          { status: 401 },
        ),
      };
    }

    return {
      user: {
        id: user._id.toString(),
        role: user.role,
      },
    };
  } catch (error: unknown) {
    console.error("API authentication error:", error);

    return {
      response: NextResponse.json(
        { message: "Authentication service error" },
        { status: 500 },
      ),
    };
  }
}
