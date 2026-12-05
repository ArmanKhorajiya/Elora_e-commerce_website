import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Product } from "@/types/product";

export type CartItem = {
  product: Product;
  quantity: number;
};

type CartState = {
  cartItems: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  setCartItems: (items: CartItem[]) => void;
  clearCart: () => void;
};

const STORAGE_KEY = "product-management-cart-v2";
const LEGACY_STORAGE_KEY = "product-management-cart";

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      cartItems: [],

      addToCart: (product, quantity = 1) => {
        if (quantity < 1 || product.stock < 1) return;

        set((state) => {
          const existingItem = state.cartItems.find(
            (item) => item.product._id === product._id,
          );

          if (existingItem) {
            return {
              cartItems: state.cartItems.map((item) =>
                item.product._id === product._id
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
                quantity: Math.min(quantity, product.stock),
              },
            ],
          };
        });
      },

      removeFromCart: (productId) => {
        set((state) => ({
          cartItems: state.cartItems.filter(
            (item) => item.product._id !== productId,
          ),
        }));
      },

      updateQuantity: (productId, quantity) => {
        if (quantity < 1) {
          set((state) => ({
            cartItems: state.cartItems.filter(
              (item) => item.product._id !== productId,
            ),
          }));
          return;
        }

        set((state) => ({
          cartItems: state.cartItems.map((item) =>
            item.product._id === productId
              ? {
                  ...item,
                  quantity: Math.min(quantity, item.product.stock),
                }
              : item,
          ),
        }));
      },

      setCartItems: (items) => set({ cartItems: items }),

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

  if (existingCart) return;

  const legacyCart = localStorage.getItem(LEGACY_STORAGE_KEY);

  if (!legacyCart) return;

  try {
    const parsedCart: CartItem[] = JSON.parse(legacyCart);

    if (Array.isArray(parsedCart)) {
      useCartStore.setState({ cartItems: parsedCart });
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
