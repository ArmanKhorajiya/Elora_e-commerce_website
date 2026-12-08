import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

import { authenticateApiRequest } from "@/lib/auth/api-auth";
import {
  deactivateProduct,
  getProductById,
  updateProduct,
} from "@/lib/services/product.service";
import { updateProductSchema } from "@/lib/validations/product";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function isDuplicateError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { message: "Invalid product ID" },
        { status: 400 },
      );
    }

    const product = await getProductById(id);

    if (!product) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ product }, { status: 200 });
  } catch (error: unknown) {
    console.error("Get product error:", error);

    return NextResponse.json(
      { message: "Failed to fetch product" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await authenticateApiRequest(request);

  if (auth.response) {
    return auth.response;
  }

  if (auth.user.role !== "admin") {
    return NextResponse.json(
      { message: "Admin access required" },
      { status: 403 },
    );
  }

  try {
    const { id } = await context.params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { message: "Invalid product ID" },
        { status: 400 },
      );
    }

    const body: unknown = await request.json();
    const validation = updateProductSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          message: "Invalid product data",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const product = await updateProduct(id, validation.data);

    if (!product) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 },
      );
    }

    revalidateTag("products", "max");

    return NextResponse.json(
      {
        message: "Product updated successfully",
        product,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    console.error("Update product error:", error);

    if (isDuplicateError(error)) {
      return NextResponse.json(
        { message: "Product slug or SKU already exists" },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { message: "Failed to update product" },
      { status: 500 },
    );
  }
}

// PUT uses the same validated update logic as PATCH.
export async function PUT(request: NextRequest, context: RouteContext) {
  return PATCH(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const auth = await authenticateApiRequest(request);

  if (auth.response) {
    return auth.response;
  }

  if (auth.user.role !== "admin") {
    return NextResponse.json(
      { message: "Admin access required" },
      { status: 403 },
    );
  }

  try {
    const { id } = await context.params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { message: "Invalid product ID" },
        { status: 400 },
      );
    }

    const product = await deactivateProduct(id);

    if (!product) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 },
      );
    }

    revalidateTag("products", "max");

    return NextResponse.json(
      {
        message: "Product deactivated successfully",
        product,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    console.error("Deactivate product error:", error);

    return NextResponse.json(
      { message: "Failed to deactivate product" },
      { status: 500 },
    );
  }
}
