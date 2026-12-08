"use server";

import mongoose from "mongoose";
import { revalidatePath, updateTag } from "next/cache";

import { getCurrentUser } from "@/lib/auth/get-user";
import {
  createProduct,
  updateProduct,
  deactivateProduct,
} from "@/lib/services/product.service";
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
  updateTag("products");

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
    await createProduct(validation.data);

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
    const product = await updateProduct(id, validation.data);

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
    const product = await deactivateProduct(id);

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
