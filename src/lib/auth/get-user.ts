import mongoose from "mongoose";

import { auth } from "@/lib/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
}

export async function getAuthenticatedUserId() {
  const session = await auth();

  return session?.user?.id ?? null;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    const userId = await getAuthenticatedUserId();

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return null;
    }

    await connectDB();

    const user = await User.findById(userId)
      .select("_id name email role")
      .lean();

    if (!user) {
      return null;
    }

    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };
  } catch (error) {
    console.error("getCurrentUser error:", error);
    return null;
  }
}
