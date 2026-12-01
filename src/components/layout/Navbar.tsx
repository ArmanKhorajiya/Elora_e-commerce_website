"use client";

import Link from "next/link";
import { useWishlist } from "@/content/WishlistContext";
import { useCart } from "@/content/CartContext";

export default function Navbar() {
  const { wishlistIds } = useWishlist();
  const { totalQuantity } = useCart();

  return (
    <header className="sticky top-0 z-50 border-b border-gray-800 bg-gray-950/95 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        {/* Logo */}
        <Link
          href="/products"
          className="text-xl font-bold tracking-tight text-white"
        >
          Product<span className="text-gray-400">Store</span>
        </Link>

        {/* Navigation links */}
        <div className="flex items-center gap-5 sm:gap-8">
          <Link
            href="/products"
            className="text-sm font-medium text-gray-300 transition hover:text-white"
          >
            Products
          </Link>

          <Link
            href="/wishlist"
            className="relative text-sm font-medium text-gray-300 transition hover:text-white"
          >
            Wishlist
            {wishlistIds.length > 0 && (
              <span className="ml-1.5 rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/cart"
            className="relative text-sm font-medium text-gray-300 transition hover:text-white"
          >
            Cart
            {totalQuantity > 0 && (
              <span className="ml-1.5 rounded-full bg-white px-2 py-0.5 text-xs text-gray-900">
                {totalQuantity}
              </span>
            )}
          </Link>

          <Link
            href="/login"
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900 transition hover:bg-gray-200"
          >
            Login
          </Link>
        </div>
      </nav>
    </header>
  );
}
