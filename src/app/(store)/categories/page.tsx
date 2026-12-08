import { Suspense } from "react";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";

interface CategoryData {
  _id: string;
  productCount: number;
  subCategories: string[];
}

async function getCategories() {
  "use cache";

  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 3600,
  });
  cacheTag("products");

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

  return categoryData.map((category) => ({
    name: category._id,
    productCount: category.productCount,
    subCategories: category.subCategories
      .filter(
        (subCategory) =>
          typeof subCategory === "string" && subCategory.trim().length > 0,
      )
      .sort((a, b) => a.localeCompare(b)),
  }));
}

async function CategoriesContent() {
  const categories = await getCategories();

  return (
    <main className="min-h-screen bg-[#080E1C] px-4 py-12 text-[#FBF9F4] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#C5A880]">
            Explore our collection
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#FBF9F4] sm:text-4xl">
            Shop by Category
          </h1>

          <p className="mt-3 max-w-2xl text-[#FBF9F4]/60">
            Browse our product categories and discover products that match your
            needs.
          </p>
        </div>

        {categories.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <section
                key={category.name}
                className="group relative overflow-hidden rounded-2xl border border-[#C5A880]/20 bg-[#101A2C] p-6 shadow-[0_8px_25px_rgba(0,0,0,0.18)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C5A880]/65 hover:bg-[#142039] hover:shadow-[0_14px_35px_rgba(0,0,0,0.3)]"
              >
                <Link
                  href={`/categories/${encodeURIComponent(category.name)}`}
                  aria-label={`Explore ${category.name} products`}
                  className="absolute inset-0 z-0 rounded-2xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#C5A880]"
                />

                <div className="pointer-events-none relative z-10">
                  <div className="mb-5 flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#C5A880]/20 bg-[#C5A880]/10 text-2xl transition-colors group-hover:bg-[#C5A880]/20">
                      🏷️
                    </div>

                    <span className="rounded-full border border-[#C5A880]/20 bg-[#C5A880]/10 px-3 py-1 text-xs font-medium text-[#C5A880]">
                      {category.productCount} products
                    </span>
                  </div>

                  <h2 className="text-xl font-bold text-[#FBF9F4] transition-colors group-hover:text-[#C5A880]">
                    {category.name}
                  </h2>

                  <p className="mt-2 text-sm text-[#FBF9F4]/55">
                    Explore products in this category.
                  </p>

                  {category.subCategories.length > 0 && (
                    <div className="pointer-events-auto relative z-10 mt-5 border-t border-[#C5A880]/15 pt-4">
                      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-[#C5A880]/75">
                        Subcategories
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {category.subCategories.map((subCategory) => (
                          <Link
                            key={subCategory}
                            href={`/categories/${encodeURIComponent(category.name)}/${encodeURIComponent(subCategory)}`}
                            className="rounded-lg border border-[#C5A880]/20 bg-[#0A1124] px-3 py-2 text-xs font-medium text-[#FBF9F4]/75 transition-all hover:border-[#C5A880]/60 hover:bg-[#C5A880]/10 hover:text-[#C5A880]"
                          >
                            {subCategory}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#C5A880]/30 bg-[#101A2C] px-6 py-16 text-center">
            <div className="mb-4 text-5xl">🏷️</div>

            <h2 className="text-xl font-semibold text-[#FBF9F4]">
              No categories available
            </h2>

            <p className="mt-2 text-sm text-[#FBF9F4]/55">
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
    <main className="min-h-screen bg-[#080E1C] px-4 py-12 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10">
          <div className="h-4 w-40 animate-pulse rounded bg-[#C5A880]/20" />
          <div className="mt-4 h-10 w-64 animate-pulse rounded bg-[#FBF9F4]/10" />
          <div className="mt-4 h-5 max-w-xl animate-pulse rounded bg-[#FBF9F4]/10" />
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-56 animate-pulse rounded-2xl border border-[#C5A880]/20 bg-[#101A2C]"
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
