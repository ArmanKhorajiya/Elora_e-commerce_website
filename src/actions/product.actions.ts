"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import { getCurrentUser } from "@/lib/auth/get-user";
import {
  createProductSchema,
  updateProductSchema,
} from "@/lib/validations/product";

export type ProductActionResult = {
  success: boolean;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

async function checkAdmin(): Promise<ProductActionResult | null> {
  const user = await getCurrentUser();

  if (!user) {
    return {
      success: false,
      message: "Authentication required. Please log in.",
    };
  }

  if (user.role !== "admin") {
    return {
      success: false,
      message: "Admin access required.",
    };
  }

  return null;
}

function isDuplicateError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function revalidateProductPages() {
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin/products");
}

export async function createProductAction(
  input: unknown,
): Promise<ProductActionResult> {
  const authError = await checkAdmin();

  if (authError) return authError;

  const validation = createProductSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      message: "Please correct the product details.",
      fieldErrors: validation.error.flatten().fieldErrors,
    };
  }

  try {
    await connectDB();

    await Product.create(validation.data);

    revalidateProductPages();

    return {
      success: true,
      message: "Product created successfully.",
    };
  } catch (error: unknown) {
    console.error("Create product action error:", error);

    if (isDuplicateError(error)) {
      return {
        success: false,
        message: "Product slug or SKU already exists.",
      };
    }

    return {
      success: false,
      message: "Failed to create product. Please try again.",
    };
  }
}

export async function updateProductAction(
  id: string,
  input: unknown,
): Promise<ProductActionResult> {
  const authError = await checkAdmin();

  if (authError) return authError;

  if (!mongoose.isValidObjectId(id)) {
    return {
      success: false,
      message: "Invalid product ID.",
    };
  }

  const validation = updateProductSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      message: "Please correct the product details.",
      fieldErrors: validation.error.flatten().fieldErrors,
    };
  }

  try {
    await connectDB();

    const product = await Product.findByIdAndUpdate(
      id,
      { $set: validation.data },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!product) {
      return {
        success: false,
        message: "Product not found.",
      };
    }

    revalidateProductPages();

    return {
      success: true,
      message: "Product updated successfully.",
    };
  } catch (error: unknown) {
    console.error("Update product action error:", error);

    if (isDuplicateError(error)) {
      return {
        success: false,
        message: "Product slug or SKU already exists.",
      };
    }

    return {
      success: false,
      message: "Failed to update product. Please try again.",
    };
  }
}

export async function deactivateProductAction(
  id: string,
): Promise<ProductActionResult> {
  const authError = await checkAdmin();

  if (authError) return authError;

  if (!mongoose.isValidObjectId(id)) {
    return {
      success: false,
      message: "Invalid product ID.",
    };
  }

  try {
    await connectDB();

    const product = await Product.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true },
    );

    if (!product) {
      return {
        success: false,
        message: "Product not found.",
      };
    }

    revalidateProductPages();

    return {
      success: true,
      message: "Product deactivated successfully.",
    };
  } catch (error: unknown) {
    console.error("Deactivate product action error:", error);

    return {
      success: false,
      message: "Failed to deactivate product. Please try again.",
    };
  }
}
