"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useSession } from "next-auth/react";

import {
  hydrateCartStore,
  useCartStore,
  selectCartTotalPrice,
  selectCartTotalQuantity,
  type CartItem,
} from "@/lib/stores/cart.store";

export type { CartItem };

type CartApiResponse = {
  message?: string;
  cartItems?: CartItem[];
};

const CART_OWNER_KEY = "product-management-cart-owner";

let activeCartUserId: string | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let saveQueue: Promise<void> = Promise.resolve();
let syncPaused = false;

async function saveCartToDatabase(userId: string, items: CartItem[]) {
  if (activeCartUserId !== userId) return;

  const response = await fetch("/api/cart", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      mode: "replace",
      items: items.map((item) => ({
        productId: item.product._id,
        variant: item.variant,
        quantity: item.quantity,
      })),
    }),
  });

  if (!response.ok) {
    throw new Error("Unable to save cart to database.");
  }
}

function queueCartSave(userId: string, items: CartItem[]) {
  const nextSave = saveQueue
    .catch(() => undefined)
    .then(() => saveCartToDatabase(userId, items));

  saveQueue = nextSave;

  return nextSave;
}

function scheduleCartSave(userId: string, items: CartItem[]) {
  if (syncPaused || activeCartUserId !== userId) return;

  if (saveTimer) {
    clearTimeout(saveTimer);
  }

  const snapshot = items.map((item) => ({
    product: item.product,
    variant: item.variant,
    quantity: item.quantity,
  }));

  saveTimer = setTimeout(() => {
    saveTimer = null;

    void queueCartSave(userId, snapshot).catch((error) => {
      console.error("Cart save error:", error);
    });
  }, 400);
}

export async function flushCartSync() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }

  if (!activeCartUserId) return;

  const userId = activeCartUserId;
  const latestItems = useCartStore.getState().cartItems;

  await queueCartSave(userId, latestItems);
}

export function suspendCartSync() {
  syncPaused = true;

  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
}

export function resumeCartSync() {
  syncPaused = false;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const previousUserId = useRef<string | null>(null);

  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (status === "loading") return;

    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    async function initializeCart() {
      await hydrateCartStore();

      if (cancelled) return;

      const storedOwner =
        typeof window !== "undefined"
          ? localStorage.getItem(CART_OWNER_KEY)
          : null;

      if (status === "unauthenticated" || !userId) {
        if (previousUserId.current || storedOwner) {
          useCartStore.getState().clearCart();
          localStorage.removeItem(CART_OWNER_KEY);
          previousUserId.current = null;
        }

        activeCartUserId = null;
        syncPaused = false;
        return;
      }

      // Do not carry one user's cart into another user's account.
      if (
        (previousUserId.current && previousUserId.current !== userId) ||
        (storedOwner && storedOwner !== userId)
      ) {
        useCartStore.getState().clearCart();
        localStorage.removeItem(CART_OWNER_KEY);
      }

      syncPaused = false;

      try {
        const isAlreadySynced = localStorage.getItem(CART_OWNER_KEY) === userId;

        let response: Response;

        if (isAlreadySynced) {
          // Refresh: database is the source of truth.
          response = await fetch("/api/cart", {
            method: "GET",
            cache: "no-store",
          });
        } else {
          // First login or guest-to-user transition: merge once.
          const localItems = useCartStore.getState().cartItems;

          response = await fetch("/api/cart", {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              mode: "merge",
              items: localItems.map((item) => ({
                productId: item.product._id,
                variant: item.variant,
                quantity: item.quantity,
              })),
            }),
          });
        }

        const data: CartApiResponse = await response.json();

        if (!response.ok || !data.cartItems) {
          throw new Error(data.message || "Cart synchronization failed.");
        }

        if (cancelled) return;

        useCartStore.getState().setCartItems(data.cartItems);

        localStorage.setItem(CART_OWNER_KEY, userId);

        previousUserId.current = userId;
        activeCartUserId = userId;

        unsubscribe = useCartStore.subscribe((state, previousState) => {
          if (state.cartItems === previousState.cartItems) return;

          scheduleCartSave(userId, state.cartItems);
        });
      } catch (error) {
        console.error("Cart synchronization error:", error);
      }
    }

    void initializeCart();

    return () => {
      cancelled = true;

      unsubscribe?.();

      if (activeCartUserId === userId) {
        activeCartUserId = null;
      }
    };
  }, [status, userId]);

  return <>{children}</>;
}

export function useCart() {
  const cartItems = useCartStore((state) => state.cartItems);
  const addToCart = useCartStore((state) => state.addToCart);
  const removeFromCart = useCartStore((state) => state.removeFromCart);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const clearCart = useCartStore((state) => state.clearCart);

  const totalQuantity = useCartStore(selectCartTotalQuantity);
  const totalPrice = useCartStore(selectCartTotalPrice);

  return {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    totalQuantity,
    totalPrice,
  };
}
