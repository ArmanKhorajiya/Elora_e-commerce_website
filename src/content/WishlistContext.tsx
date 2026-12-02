"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

type WishlistContextType = {
  wishlistIds: string[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => void;
};

type AuthUser = {
  id?: string;
  _id?: string;
};

const WishlistContext = createContext<WishlistContextType | undefined>(
  undefined,
);

const OLD_STORAGE_KEY = "product-management-wishlist";
const GUEST_STORAGE_KEY = "product-management-wishlist-guest";

type WishlistProviderProps = {
  children: ReactNode;
};

function getStorageKey(userId: string | null) {
  if (!userId) {
    return GUEST_STORAGE_KEY;
  }

  return `product-management-wishlist-${userId}`;
}

function readWishlist(key: string): string[] {
  try {
    const saved = localStorage.getItem(key);

    if (!saved) {
      return [];
    }

    const parsed: unknown = JSON.parse(saved);

    if (
      Array.isArray(parsed) &&
      parsed.every((item) => typeof item === "string")
    ) {
      return parsed;
    }
  } catch (error) {
    console.error("Failed to load wishlist:", error);
  }

  return [];
}

export function WishlistProvider({ children }: WishlistProviderProps) {
  const pathname = usePathname();

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  // Identify the currently logged-in account.
  // Re-check when navigating, especially after login/logout.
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

        const key = getStorageKey(userId);

        let savedWishlist = readWishlist(key);

        // Preserve the old shared wishlist as a guest wishlist
        // only. Do not copy it into logged-in accounts.
        if (!userId && savedWishlist.length === 0) {
          const oldWishlist = readWishlist(OLD_STORAGE_KEY);

          if (oldWishlist.length > 0) {
            savedWishlist = oldWishlist;

            localStorage.setItem(
              GUEST_STORAGE_KEY,
              JSON.stringify(oldWishlist),
            );
          }
        }

        if (cancelled) return;

        setWishlistIds(savedWishlist);
        setStorageKey(key);
        setLoadedKey(key);
      } catch (error) {
        console.error("Failed to identify wishlist account:", error);

        if (!cancelled) {
          // If authentication cannot be checked, use guest storage.
          const key = GUEST_STORAGE_KEY;

          setWishlistIds(readWishlist(key));
          setStorageKey(key);
          setLoadedKey(key);
        }
      }
    }

    setLoadedKey(null);
    loadAccountWishlist();

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // Save only after the correct account's wishlist has loaded.
  useEffect(() => {
    if (!storageKey || loadedKey !== storageKey) {
      return;
    }

    try {
      localStorage.setItem(storageKey, JSON.stringify(wishlistIds));
    } catch (error) {
      console.error("Failed to save wishlist:", error);
    }
  }, [wishlistIds, storageKey, loadedKey]);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds],
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      if (!storageKey || loadedKey !== storageKey) {
        return;
      }

      setWishlistIds((currentIds) => {
        if (currentIds.includes(productId)) {
          return currentIds.filter((id) => id !== productId);
        }

        return [...currentIds, productId];
      });
    },
    [storageKey, loadedKey],
  );

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        isWishlisted,
        toggleWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }

  return context;
}
