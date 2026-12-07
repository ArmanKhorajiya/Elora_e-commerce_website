"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { useWishlistStore } from "@/lib/stores/wishlist.store";

type AuthUser = {
  id?: string;
  _id?: string;
};

export function WishlistProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;

    async function loadAccountWishlist() {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        let userId: string | null = null;

        if (response.ok) {
          const data = await response.json();
          const user: AuthUser = data.user ?? data;

          userId = user.id ?? user._id ?? null;
        }

        if (cancelled) return;

        useWishlistStore.getState().setOwner(userId);
      } catch (error) {
        console.error("Failed to identify wishlist account:", error);

        if (!cancelled) {
          useWishlistStore.getState().setOwner(null);
        }
      }
    }

    loadAccountWishlist();

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return <>{children}</>;
}

export function useWishlist() {
  const wishlistIds = useWishlistStore((state) => state.wishlistIds);
  const isWishlisted = useWishlistStore((state) => state.isWishlisted);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);

  return {
    wishlistIds,
    isWishlisted,
    toggleWishlist,
  };
}
