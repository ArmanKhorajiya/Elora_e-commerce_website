"use client";

import { useEffect, type ReactNode } from "react";
import { useSession } from "next-auth/react";

import { useWishlistStore } from "@/lib/stores/wishlist.store";

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();

  const userId = session?.user?.id ?? null;

  useEffect(() => {
    // Wait until Auth.js has identified the current account.
    if (status === "loading") return;

    // Load the correct guest or account-specific wishlist.
    useWishlistStore
      .getState()
      .setOwner(status === "authenticated" ? userId : null);
  }, [status, userId]);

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
