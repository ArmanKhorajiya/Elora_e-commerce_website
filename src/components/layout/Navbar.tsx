
"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

import { useWishlist } from "@/content/WishlistContext";
import {
  useCart,
  flushCartSync,
  suspendCartSync,
  resumeCartSync,
} from "@/content/CartContext";
import { useCartStore } from "@/lib/stores/cart.store";

export default function Navbar() {
  const { wishlistIds } = useWishlist();
  const { totalQuantity } = useCart();
  const { data: session, status } = useSession();

  const [loggingOut, setLoggingOut] = useState(false);

  const user =
    session?.user &&
    (session.user.role === "user" || session.user.role === "admin")
      ? session.user
      : null;

  const authLoading = status === "loading";

  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U";

  async function handleLogout() {
    try {
      setLoggingOut(true);

      await flushCartSync();
      suspendCartSync();

      await signOut({
        redirect: false,
        callbackUrl: "/login",
      });

      useCartStore.getState().clearCart();

      window.location.assign("/login");
    } catch (error) {
      console.error("Logout error:", error);
      resumeCartSync();

      alert(
        "Unable to log out safely. Your cart has been preserved. Please try again.",
      );

      setLoggingOut(false);
    }
  }

  const linkClass =
    "text-sm font-medium text-gray-300 transition hover:text-white";

  return (
    <header className="sticky top-0 z-50 border-b border-gray-800 bg-gray-950/95 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link
          href={user?.role === "admin" ? "/admin" : "/products"}
          className="text-xl font-bold tracking-tight text-white"
        >
          Product<span className="text-gray-400">Store</span>
        </Link>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <Link href="/products" className={linkClass}>
            Products
          </Link>

          {user?.role !== "admin" && (
            <Link href="/cart" className={linkClass}>
              Cart
              {totalQuantity > 0 && (
                <span className="ml-1.5 rounded-full bg-white px-2 py-0.5 text-xs text-gray-900">
                  {totalQuantity}
                </span>
              )}
            </Link>
          )}

          {user?.role === "user" && (
            <>
              <Link href="/wishlist" className={linkClass}>
                Wishlist
                {wishlistIds.length > 0 && (
                  <span className="ml-1.5 rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">
                    {wishlistIds.length}
                  </span>
                )}
              </Link>

              <Link href="/orders" className={linkClass}>
                My Orders
              </Link>
            </>
          )}

          {user?.role === "admin" && (
            <>
              <Link href="/admin/products" className={linkClass}>
                Manage Products
              </Link>

              <Link href="/admin/orders" className={linkClass}>
                Manage Orders
              </Link>

              <Link href="/admin/analytics" className={linkClass}>
                Analytics
              </Link>
            </>
          )}

          {authLoading ? (
            <span className="text-sm text-gray-500">Checking...</span>
          ) : user ? (
            <div className="flex items-center gap-3">
              <Link
                href="/profile"
                title="My Profile"
                aria-label="My Profile"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-700 bg-gray-800 text-sm font-bold text-white transition hover:border-gray-500 hover:bg-gray-700"
              >
                {initials}
              </Link>

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900 transition hover:bg-gray-200 disabled:opacity-50"
              >
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                title="Guest account"
                aria-label="Guest account - Login"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-700 bg-gray-800 text-gray-300 transition hover:border-gray-500 hover:bg-gray-700 hover:text-white"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="8" r="4" />
                  <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
                </svg>
              </Link>

              <Link
                href="/login"
                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900 transition hover:bg-gray-200"
              >
                Login
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
