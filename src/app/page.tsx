
import Link from "next/link";
import { Suspense } from "react";
import { cacheLife } from "next/cache";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import ProductCard from "@/components/products/ProductCard";
import type { Product as ProductType } from "@/types/product";

async function getHomePageData() {
  "use cache";

  // Cache homepage data and revalidate it every 60 seconds.
  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 3600,
  });

  await connectDB();

  const [featuredProducts, newArrivals, categories] = await Promise.all([
    Product.find({ isActive: true })
      .sort({ rating: -1, numReviews: -1 })
      .limit(4)
      .lean(),

    Product.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(4)
      .lean(),

    Product.distinct("category", { isActive: true }),
  ]);

  function serializeProduct(
    product: (typeof featuredProducts)[number],
  ): ProductType {
    return {
      ...product,
      _id: product._id.toString(),
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    } as ProductType;
  }

  return {
    featured: featuredProducts.map(serializeProduct),
    arrivals: newArrivals.map(serializeProduct),
    availableCategories: categories
      .filter(
        (category): category is string =>
          typeof category === "string",
      )
      .sort((a, b) => a.localeCompare(b)),
  };
}

function HomePageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-12 px-6 py-16 lg:px-10">
      {[1, 2, 3].map((section) => (
        <div key={section} className="space-y-5">
          <div className="h-7 w-48 animate-pulse rounded bg-gray-200" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-2xl bg-gray-100"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

async function HomePageContent() {
  const {
    featured,
    arrivals,
    availableCategories,
  } = await getHomePageData();

  return (
    <>
      {/* Categories */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
              Explore
            </p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
              Shop by Category
            </h2>
          </div>

          <Link
            href="/categories"
            className="text-sm font-semibold text-gray-700 underline underline-offset-4 hover:text-indigo-600"
          >
            View all categories
          </Link>
        </div>

        {availableCategories.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {availableCategories.slice(0, 8).map((category) => (
              <Link
                key={category}
                href={`/products?category=${encodeURIComponent(category)}`}
                className="group rounded-2xl border border-gray-200 bg-white p-6 transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
                  🏷️
                </div>

                <h3 className="font-semibold text-gray-900 transition group-hover:text-indigo-600">
                  {category}
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  Explore products
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500">
            Categories will appear here when products are added.
          </p>
        )}
      </section>

      {/* Featured Products */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
                Customer favourites
              </p>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                Featured Products
              </h2>
              <p className="mt-2 text-gray-500">
                Discover some of our highest-rated products.
              </p>
            </div>

            <Link
              href="/products"
              className="text-sm font-semibold text-gray-700 underline underline-offset-4 hover:text-indigo-600"
            >
              View all products
            </Link>
          </div>

          {featured.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-gray-500">
              No featured products are available yet.
            </p>
          )}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
            Just added
          </p>
          <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
            New Arrivals
          </h2>
          <p className="mt-2 text-gray-500">
            Take a look at the latest products in our store.
          </p>
        </div>

        {arrivals.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {arrivals.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500">
            New products will appear here.
          </p>
        )}
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* Hero */}
      <section className="bg-gray-950 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-20 sm:py-28 lg:grid-cols-2 lg:px-10">
          <div>
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-indigo-400">
              Welcome to ZENVORA
            </p>

            <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Find products you&apos;ll love.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-gray-400 sm:text-lg">
              Explore our collection, discover new arrivals and find the right
              products for your everyday needs.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/products"
                className="rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-gray-950 transition hover:bg-gray-200"
              >
                Explore Products
              </Link>

              <Link
                href="/categories"
                className="rounded-xl border border-gray-700 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-gray-500 hover:bg-gray-900"
              >
                Browse Categories
              </Link>
            </div>
          </div>

          <div className="hidden lg:flex lg:justify-end">
            <div className="flex h-80 w-80 items-center justify-center rounded-full border border-gray-800 bg-gray-900">
              <div className="text-center">
                <div className="text-8xl">🛍️</div>
                <p className="mt-5 text-sm font-medium tracking-widest text-gray-400">
                  DISCOVER MORE
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cached product and category data */}
      <Suspense fallback={<HomePageSkeleton />}>
        <HomePageContent />
      </Suspense>

      {/* Call to action */}
      <section className="bg-indigo-600 px-6 py-14 text-center text-white">
        <h2 className="text-2xl font-bold sm:text-3xl">
          Ready to find your next favourite?
        </h2>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-indigo-100 sm:text-base">
          Browse our complete collection and discover products selected for you.
        </p>

        <Link
          href="/products"
          className="mt-7 inline-flex rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
        >
          Start Shopping
        </Link>
      </section>
    </main>
  );
}
