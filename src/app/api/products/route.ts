import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

import { authenticateApiRequest } from "@/lib/auth/api-auth";
import { createProduct, getProducts } from "@/lib/services/product.service";
import { createProductSchema } from "@/lib/validations/product";

export async function GET(request: NextRequest) {
  try {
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
    const subCategory = searchParams.get("subCategory")?.trim();
    const brand = searchParams.get("brand")?.trim();
    const search = searchParams.get("search")?.trim();
    const sort = searchParams.get("sort") || "newest";

    const minPriceParam = searchParams.get("minPrice");
    const maxPriceParam = searchParams.get("maxPrice");

    const minPrice = minPriceParam !== null ? Number(minPriceParam) : undefined;
    const maxPrice = maxPriceParam !== null ? Number(maxPriceParam) : undefined;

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

    const result = await getProducts({
      page,
      limit,
      category,
      subCategory,
      brand,
      search,
      minPrice,
      maxPrice,
      sort,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    console.error("Get products error:", error);

    return NextResponse.json(
      { message: "Failed to fetch products" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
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

    const product = await createProduct(validation.data);

    revalidateTag("products", "max");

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
