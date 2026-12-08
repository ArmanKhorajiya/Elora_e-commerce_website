import { cacheLife, cacheTag } from "next/cache";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import type {
  CreateProductInput,
  UpdateProductInput,
} from "@/lib/validations/product";

export type ProductListOptions = {
  page?: number;
  limit?: number;
  category?: string;
  subCategory?: string;
  brand?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
};

const sortOptions: Record<string, Record<string, 1 | -1>> = {
  newest: { createdAt: -1 },
  "price-asc": { price: 1 },
  "price-desc": { price: -1 },
  rating: { rating: -1 },
};

export async function getProducts(options: ProductListOptions = {}) {
  "use cache";

  // Product listing data follows the required 60-second ISR interval.
  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 3600,
  });

  // Allows product mutations to invalidate the cached listing.
  cacheTag("products");

  await connectDB();

  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(50, Math.max(1, options.limit ?? 10));

  const filter: Record<string, unknown> = {
    isActive: true,
  };

  if (options.category) filter.category = options.category;
  if (options.subCategory) filter.subCategory = options.subCategory;
  if (options.brand) filter.brand = options.brand;

  if (options.search) {
    const escapedSearch = options.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    filter.name = {
      $regex: escapedSearch,
      $options: "i",
    };
  }

  if (options.minPrice !== undefined || options.maxPrice !== undefined) {
    const priceFilter: Record<string, number> = {};

    if (options.minPrice !== undefined) {
      priceFilter.$gte = options.minPrice;
    }

    if (options.maxPrice !== undefined) {
      priceFilter.$lte = options.maxPrice;
    }

    filter.price = priceFilter;
  }

  const skip = (page - 1) * limit;
  const sort = sortOptions[options.sort ?? "newest"] ?? sortOptions.newest;

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);

  // Return plain serializable data from the cached function.
  const serializedProducts = products.map((product) => ({
    ...product,
    _id: product._id.toString(),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  }));

  return {
    products: serializedProducts,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getProductById(id: string) {
  await connectDB();

  return Product.findOne({
    _id: id,
    isActive: true,
  }).lean();
}

export async function createProduct(input: CreateProductInput) {
  await connectDB();

  return Product.create(input);
}

export async function updateProduct(id: string, input: UpdateProductInput) {
  await connectDB();

  return Product.findByIdAndUpdate(
    id,
    { $set: input },
    {
      new: true,
      runValidators: true,
    },
  );
}

export async function deactivateProduct(id: string) {
  await connectDB();

  return Product.findByIdAndUpdate(
    id,
    { $set: { isActive: false } },
    { new: true },
  );
}
