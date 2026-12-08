import { Suspense } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import ProductCard from "@/components/products/ProductCard";
import type { Product as ProductType } from "@/types/product";

interface CategoryPageProps {
  params: Promise<{
    category: string;
  }>;
}

async function getCategoryProducts(
  categoryName: string,
): Promise<ProductType[]> {
  "use cache";

  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 3600,
  });
  cacheTag("products");

  await connectDB();

  const products = await Product.find({
    category: categoryName,
    isActive: true,
  })
    .sort({ createdAt: -1 })
    .lean();

  return products.map((product) => ({
    ...product,
    _id: product._id.toString(),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  })) as ProductType[];
}

async function CategoryContent({ params }: CategoryPageProps) {
  const { category } = await params;
  const categoryName = decodeURIComponent(category);

  const formattedProducts = await getCategoryProducts(categoryName);

  if (formattedProducts.length === 0) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-gray-950 px-4 py-10 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="text-sm font-medium uppercase tracking-wider text-gray-400">
            Browse Category
          </p>

          <h1 className="mt-2 text-3xl font-bold text-white">{categoryName}</h1>

          <p className="mt-2 text-gray-400">
            {formattedProducts.length} products available
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {formattedProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      </div>
    </main>
  );
}

function CategoryLoading() {
  return (
    <main className="min-h-screen bg-gray-950 px-4 py-10 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 animate-pulse">
          <div className="h-4 w-36 rounded bg-gray-800" />
          <div className="mt-4 h-9 w-64 rounded bg-gray-800" />
          <div className="mt-3 h-4 w-48 rounded bg-gray-800" />
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-80 animate-pulse rounded-2xl bg-gray-800"
            />
          ))}
        </div>
      </div>
    </main>
  );
}

export default function CategoryPage({ params }: CategoryPageProps) {
  return (
    <Suspense fallback={<CategoryLoading />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}
