import Link from "next/link";

export default function Footer() {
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
