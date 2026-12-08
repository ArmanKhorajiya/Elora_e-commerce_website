import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#080E1C] px-4 py-16 text-[#FBF9F4] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <section className="mb-14 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[#C5A880]">
            About ELORA
          </p>

          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
            Everyday Shopping, <span className="text-[#C5A880]">Elevated.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-[#FBF9F4]/65">
            ELORA is an online shopping destination designed to make discovering
            products and managing your shopping experience simple and
            convenient.
          </p>
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#C5A880]/20 bg-[#101A2C] p-8 transition hover:border-[#C5A880]/50">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl border border-[#C5A880]/25 bg-[#C5A880]/10 text-2xl">
              🎯
            </div>

            <h2 className="text-xl font-semibold text-[#FBF9F4]">
              Our Mission
            </h2>

            <p className="mt-4 leading-7 text-[#FBF9F4]/65">
              Our goal is to provide a smooth shopping experience where
              customers can browse products, explore categories, and manage
              their orders with ease.
            </p>
          </div>

          <div className="rounded-2xl border border-[#C5A880]/20 bg-[#101A2C] p-8 transition hover:border-[#C5A880]/50">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl border border-[#C5A880]/25 bg-[#C5A880]/10 text-2xl">
              🛍️
            </div>

            <h2 className="text-xl font-semibold text-[#FBF9F4]">
              What We Offer
            </h2>

            <p className="mt-4 leading-7 text-[#FBF9F4]/65">
              Explore product browsing, search and filtering, wishlists,
              shopping carts, account access, and order management features in
              one place.
            </p>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-[#C5A880]/25 bg-[#101A2C] px-8 py-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C5A880]">
            Discover ELORA
          </p>

          <h2 className="mt-4 text-2xl font-semibold sm:text-3xl">
            Find something worth keeping.
          </h2>

          <p className="mx-auto mt-4 max-w-xl leading-7 text-[#FBF9F4]/60">
            Explore our collection and discover products for everyday life.
          </p>

          <Link
            href="/products"
            className="mt-7 inline-flex items-center gap-3 rounded-full bg-[#C5A880] px-7 py-3.5 font-semibold text-[#0A1124] transition hover:bg-[#D7C29E]"
          >
            Explore Products <span aria-hidden="true">→</span>
          </Link>
        </section>
      </div>
    </main>
  );
}
