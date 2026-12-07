import { create } from "zustand";

type WishlistState = {
  wishlistIds: string[];
  ownerKey: string | null;
  setOwner: (userId: string | null) => void;
  addToWishlist: (productId: string) => void;
  removeFromWishlist: (productId: string) => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
};

const OLD_STORAGE_KEY = "product-management-wishlist";
const GUEST_STORAGE_KEY = "product-management-wishlist-guest";

function getStorageKey(userId: string | null) {
  return userId ? `product-management-wishlist-${userId}` : GUEST_STORAGE_KEY;
}

function readWishlist(key: string): string[] {
  if (typeof window === "undefined") return [];

  try {
    const saved = localStorage.getItem(key);
    if (!saved) return [];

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

function saveWishlist(key: string, ids: string[]) {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch (error) {
    console.error("Failed to save wishlist:", error);
  }
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  wishlistIds: [],
  ownerKey: null,

  setOwner: (userId) => {
    if (typeof window === "undefined") return;

    const key = getStorageKey(userId);

    if (get().ownerKey === key) return;

    let savedWishlist = readWishlist(key);

    // Migrate the old shared wishlist to guest storage only.
    if (!userId && savedWishlist.length === 0) {
      const oldWishlist = readWishlist(OLD_STORAGE_KEY);

      if (oldWishlist.length > 0) {
        savedWishlist = oldWishlist;
        saveWishlist(GUEST_STORAGE_KEY, oldWishlist);
      }
    }

    set({
      ownerKey: key,
      wishlistIds: savedWishlist,
    });
  },

  addToWishlist: (productId) => {
    const { ownerKey, wishlistIds } = get();

    if (!ownerKey || !productId || wishlistIds.includes(productId)) {
      return;
    }

    const updatedIds = [...wishlistIds, productId];

    set({ wishlistIds: updatedIds });
    saveWishlist(ownerKey, updatedIds);
  },

  removeFromWishlist: (productId) => {
    const { ownerKey, wishlistIds } = get();

    if (!ownerKey) return;

    const updatedIds = wishlistIds.filter((id) => id !== productId);

    set({ wishlistIds: updatedIds });
    saveWishlist(ownerKey, updatedIds);
  },

  toggleWishlist: (productId) => {
    const { wishlistIds, addToWishlist, removeFromWishlist } = get();

    if (wishlistIds.includes(productId)) {
      removeFromWishlist(productId);
    } else {
      addToWishlist(productId);
    }
  },

  isWishlisted: (productId) => get().wishlistIds.includes(productId),
}));
