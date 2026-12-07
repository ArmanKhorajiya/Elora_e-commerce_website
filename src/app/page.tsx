import Link from "next/link";
import { Suspense } from "react";
import { cacheLife } from "next/cache";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import ProductCard from "@/components/products/ProductCard";
import type { Product as ProductType } from "@/types/product";

async function getHomePageData() {
  "use cache";

  // Keep homepage data cached and revalidate it every 60 seconds.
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

    Product.find({ isActive: true }).sort({ createdAt: -1 }).limit(4).lean(),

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
      .filter((category): category is string => typeof category === "string")
      .sort((a, b) => a.localeCompare(b)),
  };
}

function HomePageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-16 px-6 py-16 lg:px-10">
      {[1, 2, 3].map((section) => (
        <div key={section} className="space-y-6">
          <div className="h-3 w-28 animate-pulse rounded bg-(--border)" />
          <div className="h-8 w-56 animate-pulse rounded bg-(--border)" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-72 animate-pulse rounded-2xl bg-(--surface-muted)"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function HeroVisual() {
  return (
    <div className="relative mx-auto h-97.5 w-full max-w-130 sm:h-110">
      <div className="absolute left-1/2 top-1/2 h-75 w-75 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#C5A880]/25 sm:h-92.5 sm:w-92.5" />

      <div className="absolute left-1/2 top-1/2 h-62.5 w-62.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C5A880]/10 blur-2xl sm:h-77.5 sm:w-77.5" />

      <div className="absolute left-1/2 top-1/2 z-10 w-61.25 -translate-x-1/2 -translate-y-1/2 rounded-4xl border border-[#D9C9AC] bg-[#FBF9F4] p-6 text-[#0A1124] shadow-2xl shadow-black/25 sm:w-71.25 sm:p-8">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold tracking-[0.28em]">ELORA</span>
          <span className="h-2 w-2 rounded-full bg-[#C5A880]" />
        </div>

        <div className="my-8 flex h-36 items-center justify-center rounded-2xl bg-[#F0E9DC] sm:h-40">
          <svg
            viewBox="0 0 160 140"
            className="h-28 w-32 sm:h-32 sm:w-36"
            fill="none"
          >
            <path
              d="M42 49H118L110 119H50L42 49Z"
              stroke="#0A1124"
              strokeWidth="2.5"
            />
            <path
              d="M58 51V39C58 26 68 16 80 16C92 16 102 26 102 39V51"
              stroke="#0A1124"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M62 76H98"
              stroke="#C5A880"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M70 88H90"
              stroke="#C5A880"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <p className="text-[10px] font-semibold tracking-[0.24em] text-[#8C795A]">
          THE ELORA COLLECTION
        </p>
        <p className="mt-2 text-xl font-semibold tracking-tight">
          Everyday, elevated.
        </p>
        <div className="mt-5 h-px bg-[#DED5C7]" />
        <p className="mt-4 text-xs tracking-wide text-[#777064]">
          Discover your next favourite.
        </p>
      </div>

      {/* Discover card - navigates to Products */}
      <Link
        href="/products"
        aria-label="Discover products"
        className="absolute left-0 top-12 z-20 rounded-2xl border border-white/10 bg-[#17243A] p-4 shadow-xl transition duration-300 hover:-translate-y-1 hover:border-[#C5A880]/60 hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A880] sm:left-2 sm:top-16"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C5A880]/15">
          <svg
            viewBox="0 0 48 48"
            className="h-8 w-8"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M10 27V22C10 14.3 16.3 8 24 8C31.7 8 38 14.3 38 22V27"
              stroke="#C5A880"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <rect
              x="7"
              y="23"
              width="9"
              height="15"
              rx="4"
              stroke="#C5A880"
              strokeWidth="2.5"
            />
            <rect
              x="32"
              y="23"
              width="9"
              height="15"
              rx="4"
              stroke="#C5A880"
              strokeWidth="2.5"
            />
          </svg>
        </div>
        <p className="mt-3 text-[10px] font-medium tracking-widest text-white/60">
          DISCOVER
        </p>
      </Link>

      {/* Explore card - navigates to Categories */}
      <Link
        href="/categories"
        aria-label="Explore categories"
        className="absolute bottom-10 right-0 z-20 rounded-2xl border border-white/10 bg-[#17243A] p-4 shadow-xl transition duration-300 hover:-translate-y-1 hover:border-[#C5A880]/60 hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A880] sm:bottom-14 sm:right-1"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C5A880]/15">
          <svg
            viewBox="0 0 48 48"
            className="h-8 w-8"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M24 6L40 15V33L24 42L8 33V15L24 6Z"
              stroke="#C5A880"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M8 15L24 24L40 15M24 24V42M16 10.5L32 19.5"
              stroke="#C5A880"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <p className="mt-3 text-[10px] font-medium tracking-widest text-white/60">
          EXPLORE
        </p>
      </Link>

      <div className="absolute right-8 top-5 h-3 w-3 rounded-full bg-[#C5A880] sm:right-12 sm:top-8" />
      <div className="absolute bottom-8 left-10 h-2 w-2 rounded-full bg-[#C5A880]/60 sm:bottom-12 sm:left-14" />
    </div>
  );
}

async function HomePageContent() {
  const { featured, arrivals, availableCategories } = await getHomePageData();

  return (
    <>
      {/* Shop by Category */}
      <section className="mx-auto max-w-7xl px-6 py-16 sm:py-20 lg:px-10">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#A8895C]">
              Explore the collection
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Shop by Category
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-(--muted) sm:text-base">
              Find what you are looking for across our curated product
              categories.
            </p>
          </div>

          <Link
            href="/categories"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-foreground transition hover:text-[#A8895C]"
          >
            View all categories
            <span className="transition group-hover:translate-x-1">→</span>
          </Link>
        </div>

        {availableCategories.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {availableCategories.slice(0, 8).map((category, index) => (
              <Link
                key={category}
                href={`/products?category=${encodeURIComponent(category)}`}
                className="group relative overflow-hidden rounded-2xl border border-(--border) bg-(--surface) p-6 transition duration-300 hover:-translate-y-1 hover:border-[#C5A880] hover:shadow-xl hover:shadow-black/5"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C5A880]/50 text-sm font-semibold text-[#A8895C]">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <span className="text-xl text-(--muted) transition duration-300 group-hover:translate-x-1 group-hover:text-[#A8895C]">
                    →
                  </span>
                </div>

                <div className="mt-8">
                  <h3 className="text-lg font-semibold text-foreground transition group-hover:text-[#A8895C]">
                    {category}
                  </h3>
                  <p className="mt-2 text-sm text-(--muted)">
                    Explore collection
                  </p>
                </div>

                <div className="absolute -bottom-8 -right-8 h-24 w-24 rounded-full border border-[#C5A880]/15 transition duration-500 group-hover:scale-125" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-(--border) bg-(--surface) p-8 text-center text-(--muted)">
            Categories will appear here when products are added.
          </p>
        )}
      </section>

      {/* Featured Products */}
      <section className="border-y border-(--border) bg-(--surface-muted) py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#A8895C]">
                Customer favourites
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Featured Products
              </h2>
              <p className="mt-3 text-sm leading-7 text-(--muted) sm:text-base">
                Discover some of our highest-rated products.
              </p>
            </div>

            <Link
              href="/products"
              className="group inline-flex items-center gap-2 text-sm font-semibold text-foreground transition hover:text-[#A8895C]"
            >
              View all products
              <span className="transition group-hover:translate-x-1">→</span>
            </Link>
          </div>

          {featured.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-(--border) p-8 text-center text-(--muted)">
              No featured products are available yet.
            </p>
          )}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="mx-auto max-w-7xl px-6 py-16 sm:py-20 lg:px-10">
        <div className="mb-9">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#A8895C]">
            Recently added
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            New Arrivals
          </h2>
          <p className="mt-3 text-sm leading-7 text-(--muted) sm:text-base">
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
          <p className="rounded-2xl border border-dashed border-(--border) bg-(--surface) p-8 text-center text-(--muted)">
            New products will appear here.
          </p>
        )}
      </section>
    </>
  );
}

function HomePageFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#080E1C] text-white">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
        {/* Brand */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-3"
            aria-label="ELORA home"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#C5A880] text-lg font-semibold text-[#C5A880]">
              E
            </span>
            <span className="text-xl font-semibold tracking-[0.24em]">
              ELORA
            </span>
          </Link>

          <p className="mt-5 max-w-sm text-sm leading-7 text-white/55">
            Discover thoughtfully selected products for the things that matter
            in everyday life.
          </p>
        </div>

        {/* Explore */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C5A880]">
            Explore
          </h3>
          <div className="mt-5 flex flex-col gap-3 text-sm text-white/65">
            <Link href="/products" className="transition hover:text-white">
              All Products
            </Link>
            <Link href="/categories" className="transition hover:text-white">
              Categories
            </Link>
            <Link href="/wishlist" className="transition hover:text-white">
              Wishlist
            </Link>
          </div>
        </div>

        {/* Your Account */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C5A880]">
            Your Account
          </h3>
          <div className="mt-5 flex flex-col gap-3 text-sm text-white/65">
            <Link href="/login" className="transition hover:text-white">
              Sign In
            </Link>
            <Link href="/register" className="transition hover:text-white">
              Create Account
            </Link>
            <Link href="/orders" className="transition hover:text-white">
              My Orders
            </Link>
            <Link href="/cart" className="transition hover:text-white">
              Shopping Cart
            </Link>
          </div>
        </div>

        {/* Information */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C5A880]">
            Information
          </h3>
          <div className="mt-5 flex flex-col gap-3 text-sm text-white/65">
            <Link href="/about" className="transition hover:text-white">
              About Us
            </Link>
            <Link href="/contact" className="transition hover:text-white">
              Contact Us
            </Link>
            <Link href="/terms" className="transition hover:text-white">
              Terms & Conditions
            </Link>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <p>© 2026 ELORA. All rights reserved.</p>
          <p className="tracking-wider">A BETTER WAY TO DISCOVER</p>
        </div>
      </div>
    </footer>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0A1124] text-[#FBF9F4]">
        <div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-[#C5A880]/10 blur-3xl" />
        <div className="absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-[#C5A880]/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-6 py-16 sm:py-20 lg:grid-cols-2 lg:gap-12 lg:px-10 lg:py-24">
          <div className="relative z-10">
            <p className="mb-6 inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.28em] text-[#C5A880]">
              <span className="h-px w-8 bg-[#C5A880]" />
              Welcome to ELORA
            </p>

            <h1 className="max-w-2xl text-5xl font-semibold leading-[1.12] tracking-tight sm:text-6xl lg:text-7xl">
              Find what you love.
              <span className="mt-2 block font-normal text-[#C5A880]">
                Make it yours.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-sm leading-8 text-white/65 sm:text-base">
              Explore a collection made for everyday living. Discover useful
              finds, new arrivals and products worth coming back for.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/products"
                className="inline-flex items-center justify-center gap-3 rounded-full bg-[#C5A880] px-7 py-3.5 text-sm font-semibold text-[#0A1124] transition hover:bg-[#D7C29E]"
              >
                Explore Products
                <span aria-hidden="true">→</span>
              </Link>

              <Link
                href="/categories"
                className="inline-flex items-center justify-center rounded-full border border-white/25 px-7 py-3.5 text-sm font-semibold text-white transition hover:border-[#C5A880] hover:bg-white/5"
              >
                Browse Categories
              </Link>
            </div>

            <div className="mt-12 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/10 pt-7">
              <div>
                <p className="text-sm font-semibold text-white">
                  Curated Finds
                </p>
                <p className="mt-1 text-xs text-white/45">Explore with ease</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Fresh Arrivals
                </p>
                <p className="mt-1 text-xs text-white/45">
                  Something new to see
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Easy Shopping
                </p>
                <p className="mt-1 text-xs text-white/45">
                  From browse to checkout
                </p>
              </div>
            </div>
          </div>

          <div className="relative">
            <HeroVisual />
          </div>
        </div>
      </section>

      {/* Cached products and categories */}
      <Suspense fallback={<HomePageSkeleton />}>
        <HomePageContent />
      </Suspense>

      {/* Call to action */}
      <section className="px-6 py-16 sm:py-20">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-4xl bg-[#0A1124] px-7 py-14 text-center text-white sm:px-12 sm:py-16">
          <div className="absolute -left-20 -top-24 h-64 w-64 rounded-full border border-[#C5A880]/20" />
          <div className="absolute -bottom-32 -right-16 h-72 w-72 rounded-full border border-[#C5A880]/20" />

          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#C5A880]">
              Your next discovery starts here
            </p>

            <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Find something worth keeping.
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/60 sm:text-base">
              Browse the collection and discover products selected for everyday
              life.
            </p>

            <Link
              href="/products"
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#C5A880] px-7 py-3.5 text-sm font-semibold text-[#0A1124] transition hover:bg-[#D7C29E]"
            >
              Start Shopping
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <HomePageFooter />
    </main>
  );
}
