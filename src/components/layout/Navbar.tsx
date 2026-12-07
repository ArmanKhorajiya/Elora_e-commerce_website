"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const pathname = usePathname();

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

  const linkClass = (href: string) => {
    const active =
      pathname === href ||
      (href !== "/products" && pathname.startsWith(`${href}/`));

    return `rounded-lg px-3 py-2 text-sm font-semibold transition ${
      active
        ? "bg-[#F1E9D9] text-[#9B7842]"
        : "text-[#344054] hover:bg-[#F5F1E9] hover:text-[#9B7842]"
    }`;
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#E8DFD0] bg-[#FBF9F4]/95 shadow-sm backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-3 sm:px-6 lg:px-10">
        {/* Brand */}
        <Link
          href={user?.role === "admin" ? "/admin" : "/products"}
          className="flex shrink-0 items-center"
          aria-label="ZENVORA Home"
        >
          <Image
            src="/zenvora_logo.png"
            alt="ZENVORA"
            width={180}
            height={80}
            priority
            className="h-14 w-auto object-contain"
          />
        </Link>

        {/* Navigation Links */}
        <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-2">
          <Link href="/products" className={linkClass("/products")}>
            Products
          </Link>

          {user?.role !== "admin" && (
            <Link href="/cart" className={linkClass("/cart")}>
              Cart
              {totalQuantity > 0 && (
                <span className="ml-1.5 rounded-full bg-[#A88958] px-2 py-0.5 text-xs text-white">
                  {totalQuantity}
                </span>
              )}
            </Link>
          )}

          {user?.role === "user" && (
            <>
              <Link href="/wishlist" className={linkClass("/wishlist")}>
                Wishlist
                {wishlistIds.length > 0 && (
                  <span className="ml-1.5 rounded-full bg-[#A88958] px-2 py-0.5 text-xs text-white">
                    {wishlistIds.length}
                  </span>
                )}
              </Link>

              <Link href="/orders" className={linkClass("/orders")}>
                My Orders
              </Link>
            </>
          )}

          {user?.role === "admin" && (
            <>
              <Link
                href="/admin/products"
                className={linkClass("/admin/products")}
              >
                Manage Products
              </Link>

              <Link href="/admin/orders" className={linkClass("/admin/orders")}>
                Manage Orders
              </Link>

              <Link
                href="/admin/analytics"
                className={linkClass("/admin/analytics")}
              >
                Analytics
              </Link>
            </>
          )}
        </div>

        {/* Account Actions */}
        <div className="flex shrink-0 items-center gap-3">
          {authLoading ? (
            <span className="text-sm text-[#667085]">Checking...</span>
          ) : user ? (
            <>
              <Link
                href="/profile"
                title="My Profile"
                aria-label="My Profile"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D8C8AC] bg-[#F1E9D9] text-sm font-bold text-[#80633A] transition hover:bg-[#E9DDC8]"
              >
                {initials}
              </Link>

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-lg bg-[#17243A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#263852] disabled:opacity-50"
              >
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                title="Guest account"
                aria-label="Guest account - Login"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D8C8AC] bg-white text-[#344054] transition hover:border-[#A88958] hover:text-[#9B7842]"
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
                className="rounded-lg bg-[#17243A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#263852]"
              >
                Login
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
