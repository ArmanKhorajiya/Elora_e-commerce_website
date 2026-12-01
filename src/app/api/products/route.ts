import { NextRequest, NextResponse } from "next/server";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import { authenticateApiRequest } from "@/lib/auth/api-auth";
import { createProductSchema } from "@/lib/validations/product";

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);

    const page = Math.max(
      1,
      Number.parseInt(searchParams.get("page") || "1", 10) || 1,
    );

    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(searchParams.get("limit") || "10", 10) || 10),
    );

    const category = searchParams.get("category")?.trim();
    const search = searchParams.get("search")?.trim();

    const filter: Record<string, unknown> = {
      isActive: true,
    };

    if (category) {
      filter.category = category;
    }

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.name = {
        $regex: escapedSearch,
        $options: "i",
      };
    }

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Product.countDocuments(filter),
    ]);

    return NextResponse.json(
      {
        products,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    console.error("Get products error:", error);

    return NextResponse.json(
      { message: "Failed to fetch products" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  // Authenticate the request
  const auth = await authenticateApiRequest(request);

  if (auth.response) {
    return auth.response;
  }

  // Only admins can create products
  if (auth.user.role !== "admin") {
    return NextResponse.json(
      { message: "Admin access required" },
      { status: 403 },
    );
  }

  try {
    const body: unknown = await request.json();

    const validation = createProductSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          message: "Invalid product data",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    await connectDB();

    const product = await Product.create(validation.data);

    return NextResponse.json(
      {
        message: "Product created successfully",
        product,
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    console.error("Create product error:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { message: "Product slug or SKU already exists" },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { message: "Failed to create product" },
      { status: 500 },
    );
  }
}
