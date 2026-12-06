import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Product } from "@/types/product";

export type CartItem = {
  product: Product;
  variant: string;
  quantity: number;
};

type CartState = {
  cartItems: CartItem[];
  addToCart: (product: Product, quantity?: number, variant?: string) => void;
  removeFromCart: (productId: string, variant?: string) => void;
  updateQuantity: (
    productId: string,
    quantity: number,
    variant?: string,
  ) => void;
  setCartItems: (items: CartItem[]) => void;
  clearCart: () => void;
};

const STORAGE_KEY = "product-management-cart-v2";
const LEGACY_STORAGE_KEY = "product-management-cart";

function normalizeCartItems(items: CartItem[]): CartItem[] {
  return items.map((item) => ({
    ...item,
    variant: typeof item.variant === "string" ? item.variant : "",
  }));
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      cartItems: [],

      addToCart: (product, quantity = 1, variant = "") => {
        if (quantity < 1 || product.stock < 1) return;

        const selectedVariant = variant.trim();

        set((state) => {
          const existingItem = state.cartItems.find(
            (item) =>
              item.product._id === product._id &&
              item.variant === selectedVariant,
          );

          if (existingItem) {
            return {
              cartItems: state.cartItems.map((item) =>
                item.product._id === product._id &&
                item.variant === selectedVariant
                  ? {
                      ...item,
                      product,
                      quantity: Math.min(
                        item.quantity + quantity,
                        product.stock,
                      ),
                    }
                  : item,
              ),
            };
          }

          return {
            cartItems: [
              ...state.cartItems,
              {
                product,
                variant: selectedVariant,
                quantity: Math.min(quantity, product.stock),
              },
            ],
          };
        });
      },

      removeFromCart: (productId, variant = "") => {
        set((state) => ({
          cartItems: state.cartItems.filter(
            (item) =>
              !(
                item.product._id === productId &&
                item.variant === variant.trim()
              ),
          ),
        }));
      },

      updateQuantity: (productId, quantity, variant = "") => {
        const selectedVariant = variant.trim();

        if (quantity < 1) {
          set((state) => ({
            cartItems: state.cartItems.filter(
              (item) =>
                !(
                  item.product._id === productId &&
                  item.variant === selectedVariant
                ),
            ),
          }));
          return;
        }

        set((state) => ({
          cartItems: state.cartItems.map((item) =>
            item.product._id === productId && item.variant === selectedVariant
              ? {
                  ...item,
                  quantity: Math.min(quantity, item.product.stock),
                }
              : item,
          ),
        }));
      },

      setCartItems: (items) => set({ cartItems: normalizeCartItems(items) }),

      clearCart: () => set({ cartItems: [] }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        cartItems: state.cartItems,
      }),
    },
  ),
);

export async function hydrateCartStore() {
  if (typeof window === "undefined") return;

  await useCartStore.persist.rehydrate();

  const existingCart = localStorage.getItem(STORAGE_KEY);

  if (existingCart) {
    const currentItems = useCartStore.getState().cartItems;
    useCartStore.getState().setCartItems(currentItems);
    return;
  }

  const legacyCart = localStorage.getItem(LEGACY_STORAGE_KEY);

  if (!legacyCart) return;

  try {
    const parsedCart: CartItem[] = JSON.parse(legacyCart);

    if (Array.isArray(parsedCart)) {
      useCartStore.getState().setCartItems(parsedCart);
    }
  } catch {
    // Ignore invalid legacy cart data.
  }

  localStorage.removeItem(LEGACY_STORAGE_KEY);
}

export const selectCartTotalQuantity = (state: CartState) =>
  state.cartItems.reduce((total, item) => total + item.quantity, 0);

export const selectCartTotalPrice = (state: CartState) =>
  state.cartItems.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0,
  );
