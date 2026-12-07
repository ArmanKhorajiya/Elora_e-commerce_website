import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";

interface CategoryData {
  _id: string;
  productCount: number;
  subCategories: string[];
}

async function CategoriesContent() {
  await connection();
  await connectDB();

  const categoryData = (await Product.aggregate([
    {
      $match: {
        isActive: true,
      },
    },
    {
      $group: {
        _id: "$category",
        productCount: {
          $sum: 1,
        },
        subCategories: {
          $addToSet: "$subCategory",
        },
      },
    },
    {
      $sort: {
        _id: 1,
      },
    },
  ])) as CategoryData[];

  const categories = categoryData.map((category) => ({
    name: category._id,
    productCount: category.productCount,
    subCategories: category.subCategories
      .filter(
        (subCategory) =>
          typeof subCategory === "string" && subCategory.trim().length > 0,
      )
      .sort((a, b) => a.localeCompare(b)),
  }));

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
            Explore our collection
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Shop by Category
          </h1>

          <p className="mt-3 max-w-2xl text-gray-500">
            Browse our product categories and discover products that match your
            needs.
          </p>
        </div>

        {categories.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <section
                key={category.name}
                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
              >
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
                    🏷️
                  </div>

                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                    {category.productCount} products
                  </span>
                </div>

                <Link
                  href={`/categories/${encodeURIComponent(category.name)}`}
                  className="text-xl font-bold text-gray-900 transition hover:text-indigo-600"
                >
                  {category.name}
                </Link>

                <p className="mt-2 text-sm text-gray-500">
                  Explore products in this category.
                </p>

                {category.subCategories.length > 0 && (
                  <div className="mt-5 border-t border-gray-100 pt-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Subcategories
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {category.subCategories.map((subCategory) => (
                        <Link
                          key={subCategory}
                          href={`/categories/${encodeURIComponent(category.name)}/${encodeURIComponent(subCategory)}`}
                          className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          {subCategory}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
            <div className="mb-4 text-5xl">🏷️</div>

            <h2 className="text-xl font-semibold text-gray-900">
              No categories available
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Categories will appear here when products are added.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

function CategoriesLoading() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10">
          <div className="h-4 w-40 animate-pulse rounded bg-gray-200" />
          <div className="mt-4 h-10 w-64 animate-pulse rounded bg-gray-200" />
          <div className="mt-4 h-5 max-w-xl animate-pulse rounded bg-gray-200" />
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-56 animate-pulse rounded-2xl border border-gray-200 bg-white"
            />
          ))}
        </div>
      </div>
    </main>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<CategoriesLoading />}>
      <CategoriesContent />
    </Suspense>
  );
}
