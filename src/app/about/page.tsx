import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-16 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <section className="mb-12 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
            About Us
          </p>

          <h1 className="mt-3 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
            Welcome to ProductStore
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-gray-600">
            A simple and convenient place to explore products, discover
            categories, and manage your shopping experience.
          </p>
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
              🎯
            </div>

            <h2 className="text-xl font-bold text-gray-900">Our Mission</h2>

            <p className="mt-3 leading-7 text-gray-600">
              Our goal is to provide a smooth shopping experience where
              customers can easily browse products, explore categories, and
              manage their orders.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
              🛍️
            </div>

            <h2 className="text-xl font-bold text-gray-900">What We Offer</h2>

            <p className="mt-3 leading-7 text-gray-600">
              ProductStore provides product browsing, search and filtering,
              wishlists, shopping carts, secure account access, and order
              management features.
            </p>
          </div>
        </section>

        <section className="mt-8 rounded-2xl bg-gray-950 px-8 py-10 text-center text-white">
          <h2 className="text-2xl font-bold">Start Exploring</h2>

          <p className="mx-auto mt-3 max-w-xl leading-7 text-gray-400">
            Discover our product collection and find what you are looking for.
          </p>

          <Link
            href="/products"
            className="mt-6 inline-flex rounded-xl bg-white px-6 py-3 font-semibold text-gray-900 transition hover:bg-gray-200"
          >
            Explore Products
          </Link>
        </section>
      </div>
    </main>
  );
}
