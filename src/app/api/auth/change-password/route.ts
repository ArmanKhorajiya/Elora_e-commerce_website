import { connection, NextResponse, type NextRequest } from "next/server";

import connectDB from "@/lib/mongodb";
import { authenticateApiRequest } from "@/lib/auth/api-auth";
import {
  hashPassword,
  isPasswordWithinLimit,
  verifyPassword,
} from "@/lib/auth/password";
import User from "@/models/User";

export async function POST(request: NextRequest) {
  await connection();

  const authResult = await authenticateApiRequest(request);

  if (authResult.response) {
    return authResult.response;
  }

  try {
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("currentPassword" in body) ||
      !("newPassword" in body) ||
      typeof body.currentPassword !== "string" ||
      typeof body.newPassword !== "string"
    ) {
      return NextResponse.json(
        { message: "Please provide your current and new passwords." },
        { status: 400 },
      );
    }

    const { currentPassword, newPassword } = body;

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { message: "All password fields are required." },
        { status: 400 },
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { message: "New password must contain at least 8 characters." },
        { status: 400 },
      );
    }

    if (
      !isPasswordWithinLimit(currentPassword) ||
      !isPasswordWithinLimit(newPassword)
    ) {
      return NextResponse.json(
        { message: "Password cannot exceed 72 UTF-8 bytes." },
        { status: 400 },
      );
    }

    await connectDB();

    const user = await User.findById(authResult.user.id).select("+password");

    if (!user) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    if (!user.password) {
      return NextResponse.json(
        {
          message:
            "This account uses Google sign-in and does not have a local password.",
        },
        { status: 403 },
      );
    }

    const currentPasswordIsValid = await verifyPassword(
      currentPassword,
      user.password,
    );

    if (!currentPasswordIsValid) {
      return NextResponse.json(
        { message: "Your current password is incorrect." },
        { status: 400 },
      );
    }

    const newPasswordIsSame = await verifyPassword(newPassword, user.password);

    if (newPasswordIsSame) {
      return NextResponse.json(
        {
          message:
            "Your new password must be different from your current password.",
        },
        { status: 400 },
      );
    }

    user.password = await hashPassword(newPassword);
    await user.save();

    return NextResponse.json(
      { message: "Password changed successfully." },
      { status: 200 },
    );
  } catch (error: unknown) {
    console.error("Change password error:", error);

    return NextResponse.json(
      { message: "Something went wrong while changing your password." },
      { status: 500 },
    );
  }
}
