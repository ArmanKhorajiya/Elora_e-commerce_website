"use client";

import { useEffect, type ReactNode } from "react";

import type { Product } from "@/types/product";
import {
  hydrateCartStore,
  useCartStore,
  selectCartTotalPrice,
  selectCartTotalQuantity,
} from "@/lib/stores/cart.store";

export type CartItem = {
  product: Product;
  quantity: number;
};

export function CartProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    void hydrateCartStore();
  }, []);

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
