import { connection } from "next/server";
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

export default async function CategoryPage({ params }: CategoryPageProps) {
  await connection();

  const { category } = await params;
  const categoryName = decodeURIComponent(category);

  await connectDB();

  const products = await Product.find({
    category: categoryName,
    isActive: true,
  })
    .sort({ createdAt: -1 })
    .lean();

  if (products.length === 0) {
    notFound();
  }

  const formattedProducts: ProductType[] = products.map((product) => ({
    ...product,
    _id: product._id.toString(),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  })) as ProductType[];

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
