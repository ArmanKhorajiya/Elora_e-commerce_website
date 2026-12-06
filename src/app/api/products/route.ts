import { NextRequest, NextResponse } from "next/server";
import type { SortOrder } from "mongoose";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import { authenticateApiRequest } from "@/lib/auth/api-auth";
import { createProductSchema } from "@/lib/validations/product";

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);

    // Pagination
    const page = Math.max(
      1,
      Number.parseInt(searchParams.get("page") || "1", 10) || 1,
    );

    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(searchParams.get("limit") || "10", 10) || 10),
    );

    // Filters
    const category = searchParams.get("category")?.trim();
    const subCategory = searchParams.get("subCategory")?.trim();
    const brand = searchParams.get("brand")?.trim();
    const search = searchParams.get("search")?.trim();

    const minPriceParam = searchParams.get("minPrice");
    const maxPriceParam = searchParams.get("maxPrice");

    const minPrice = minPriceParam !== null ? Number(minPriceParam) : undefined;

    const maxPrice = maxPriceParam !== null ? Number(maxPriceParam) : undefined;

    // Validate price filters
    if (
      (minPrice !== undefined &&
        (!Number.isFinite(minPrice) || minPrice < 0)) ||
      (maxPrice !== undefined &&
        (!Number.isFinite(maxPrice) || maxPrice < 0)) ||
      (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)
    ) {
      return NextResponse.json(
        { message: "Invalid price range" },
        { status: 400 },
      );
    }

    // Sorting
    const sort = searchParams.get("sort") || "newest";

    const sortOptions: Record<string, Record<string, SortOrder>> = {
      newest: { createdAt: -1 },
      "price-asc": { price: 1 },
      "price-desc": { price: -1 },
      rating: { rating: -1 },
    };

    const sortOrder = sortOptions[sort] ?? sortOptions.newest;

    // Build database filter
    const filter: Record<string, unknown> = {
      isActive: true,
    };

    if (category) {
      filter.category = category;
    }

    if (subCategory) {
      filter.subCategory = subCategory;
    }

    if (brand) {
      filter.brand = brand;
    }

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.name = {
        $regex: escapedSearch,
        $options: "i",
      };
    }

    // Price range
    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter: Record<string, number> = {};

      if (minPrice !== undefined) {
        priceFilter.$gte = minPrice;
      }

      if (maxPrice !== undefined) {
        priceFilter.$lte = maxPrice;
      }

      filter.price = priceFilter;
    }

    // Server-side pagination
    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortOrder).skip(skip).limit(limit).lean(),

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
