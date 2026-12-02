"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useWishlist } from "@/content/WishlistContext";
import { useCart } from "@/content/CartContext";

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
}

export default function Navbar() {
  const { wishlistIds } = useWishlist();
  const { totalQuantity } = useCart();

  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function checkUser() {
      try {
        setAuthLoading(true);

        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          signal: controller.signal,
        });

        if (!response.ok) {
          setUser(null);
          return;
        }

        const data = await response.json();

        // Supports either { user: {...} } or direct user response.
        const currentUser = data.user ?? data;

        if (
          currentUser &&
          (currentUser.role === "user" || currentUser.role === "admin")
        ) {
          setUser(currentUser);
        } else {
          setUser(null);
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setUser(null);
      } finally {
        if (!controller.signal.aborted) {
          setAuthLoading(false);
        }
      }
    }

    checkUser();

    return () => controller.abort();
  }, [pathname]);

  async function handleLogout() {
    try {
      setLoggingOut(true);

      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      setUser(null);
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      alert("Unable to log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  const linkClass =
    "text-sm font-medium text-gray-300 transition hover:text-white";

  return (
    <header className="sticky top-0 z-50 border-b border-gray-800 bg-gray-950/95 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link
          href="/products"
          className="text-xl font-bold tracking-tight text-white"
        >
          Product<span className="text-gray-400">Store</span>
        </Link>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          {/* Common links */}
          <Link href="/products" className={linkClass}>
            Products
          </Link>

          {/* Normal user navigation */}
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

              <Link href="/cart" className={linkClass}>
                Cart
                {totalQuantity > 0 && (
                  <span className="ml-1.5 rounded-full bg-white px-2 py-0.5 text-xs text-gray-900">
                    {totalQuantity}
                  </span>
                )}
              </Link>

              <Link href="/orders" className={linkClass}>
                My Orders
              </Link>
            </>
          )}

          {/* Admin navigation */}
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

          {/* Authentication actions */}
          {authLoading ? (
            <span className="text-sm text-gray-500">Checking...</span>
          ) : user ? (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-gray-400 sm:inline">
                {user.name}
                {user.role === "admin" && (
                  <span className="ml-1 text-blue-400">(Admin)</span>
                )}
              </span>

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900 transition hover:bg-gray-200 disabled:opacity-50"
              >
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900 transition hover:bg-gray-200"
            >
              Login
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
