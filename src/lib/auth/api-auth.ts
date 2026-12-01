import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import connectDB from "@/lib/mongodb";
import { verifyToken } from "@/lib/auth/jwt";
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
  request: NextRequest,
): Promise<ApiAuthResult> {
  try {
    // 1. Read the authentication cookie
    const token = request.cookies.get("auth-token")?.value;

    if (!token) {
      return {
        response: NextResponse.json(
          { message: "Authentication required" },
          { status: 401 },
        ),
      };
    }

    // 2. Verify JWT
    const payload = await verifyToken(token);

    if (!payload || !mongoose.isValidObjectId(payload.userId)) {
      return {
        response: NextResponse.json(
          { message: "Invalid or expired token" },
          { status: 401 },
        ),
      };
    }

    // 3. Verify that the user still exists in the database
    await connectDB();

    const user = await User.findById(payload.userId).select("_id role").lean();

    if (!user) {
      return {
        response: NextResponse.json(
          { message: "User not found" },
          { status: 401 },
        ),
      };
    }

    // 4. Return authenticated user information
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
