"use client";

import Link from "next/link";
import { useCart } from "@/content/CartContext";
import Image from "next/image";
export default function CartPage() {
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    totalQuantity,
    totalPrice,
  } = useCart();

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);

  if (cartItems.length === 0) {
    return (
      <main className="min-h-screen bg-gray-950 px-6 py-16 text-white">
        <div className="mx-auto max-w-4xl text-center">
          <div className="text-6xl">🛒</div>

          <h1 className="mt-6 text-3xl font-bold">Your cart is empty</h1>

          <p className="mt-3 text-gray-400">
            Looks like you haven&apos;t added anything to your cart yet.
          </p>

          <Link
            href="/products"
            className="mt-8 inline-block rounded-xl bg-white px-6 py-3 font-semibold text-gray-900 transition hover:bg-gray-200"
          >
            Explore products
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-950 px-6 py-10 text-white">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10">
          <h1 className="text-3xl font-bold">Shopping Cart</h1>

          <p className="mt-2 text-gray-400">
            {totalQuantity} item(s) in your cart
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Cart items */}
          <div className="space-y-4 lg:col-span-2">
            {cartItems.map(({ product, variant = "", quantity }) => (
              <article
                key={`${product._id}-${variant}`}
                className="flex flex-col gap-5 rounded-2xl border border-gray-800 bg-gray-900 p-5 sm:flex-row"
              >
                {/* Product image */}
                <Link
                  href={`/products/${product._id}`}
                  className="flex h-32 w-full shrink-0 items-center justify-center rounded-xl bg-gray-800 sm:w-32"
                >
                  {product.images?.[0] ? (
                    <Image
                      src={product.images[0]}
                      alt={product.name}
                      width={128}
                      height={128}
                      unoptimized
                      className="h-full w-full rounded-xl object-contain p-3"
                    />
                  ) : (
                    <span className="text-4xl">📦</span>
                  )}
                </Link>

                {/* Product details */}
                <div className="flex flex-1 flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-gray-400">
                      {product.category}
                    </p>

                    <Link
                      href={`/products/${product._id}`}
                      className="mt-2 inline-block text-lg font-semibold hover:text-gray-300"
                    >
                      {product.name}
                    </Link>

                    {variant && (
                      <p className="mt-2 text-sm text-indigo-300">
                        Variant: {variant}
                      </p>
                    )}

                    <p className="mt-2 text-sm text-gray-400">
                      {formatPrice(product.price)} each
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    {/* Quantity controls */}
                    <div className="flex items-center rounded-lg border border-gray-700">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(product._id, quantity - 1, variant)
                        }
                        disabled={quantity <= 1}
                        className="px-4 py-2 text-lg transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>

                      <span className="min-w-10 text-center text-sm">
                        {quantity}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(product._id, quantity + 1, variant)
                        }
                        disabled={quantity >= product.stock}
                        className="px-4 py-2 text-lg transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    {/* Item total and remove */}
                    <div className="text-right">
                      <p className="font-semibold">
                        {formatPrice(product.price * quantity)}
                      </p>

                      <button
                        type="button"
                        onClick={() => removeFromCart(product._id, variant)}
                        className="mt-2 text-sm text-red-400 transition hover:text-red-300"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}

            <Link
              href="/products"
              className="inline-block pt-3 text-sm text-gray-400 transition hover:text-white"
            >
              ← Continue shopping
            </Link>
          </div>

          {/* Order summary */}
          <aside className="h-fit rounded-2xl border border-gray-800 bg-gray-900 p-6">
            <h2 className="text-xl font-semibold">Order Summary</h2>

            <div className="mt-6 space-y-4 text-sm">
              <div className="flex justify-between text-gray-400">
                <span>Items</span>
                <span>{totalQuantity}</span>
              </div>

              <div className="flex justify-between text-gray-400">
                <span>Subtotal</span>
                <span>{formatPrice(totalPrice)}</span>
              </div>

              <div className="flex justify-between text-gray-400">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>

              <div className="border-t border-gray-800 pt-4">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>{formatPrice(totalPrice)}</span>
                </div>
              </div>
            </div>

            <Link
              href="/checkout"
              className="mt-6 block w-full rounded-xl bg-white px-5 py-3 text-center font-semibold text-gray-900 transition hover:bg-gray-200"
            >
              Proceed to Checkout
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
