"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import type { Product } from "@/types/product";
import { useCart } from "@/content/CartContext";

interface ProductDetailsClientProps {
  id: string;
}

export default function ProductDetailsClient({
  id,
}: ProductDetailsClientProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [addedToCart, setAddedToCart] = useState(false);

  const { addToCart } = useCart();

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProduct() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`/api/products/${id}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error("Product not found");
          }

          throw new Error("Failed to load product details");
        }

        const data = await response.json();
        const productData: Product = data.product ?? data;

        setProduct(productData);
        setQuantity(1);
      } catch (error: unknown) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setError(
          error instanceof Error ? error.message : "Something went wrong",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchProduct();

    return () => {
      controller.abort();
    };
  }, [id]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-900 px-6 py-12">
        <div className="mx-auto max-w-6xl animate-pulse">
          <div className="mb-8 h-5 w-32 rounded bg-gray-800" />

          <div className="grid gap-10 md:grid-cols-2">
            <div className="h-96 rounded-2xl bg-gray-800" />

            <div className="space-y-5">
              <div className="h-8 w-3/4 rounded bg-gray-800" />
              <div className="h-5 w-1/2 rounded bg-gray-800" />
              <div className="h-10 w-1/3 rounded bg-gray-800" />
              <div className="h-24 rounded bg-gray-800" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="min-h-screen bg-gray-900 px-6 py-16 text-center text-white">
        <h1 className="text-2xl font-bold">{error || "Product not found"}</h1>

        <p className="mt-3 text-gray-400">
          This product may have been removed or is unavailable.
        </p>

        <Link
          href="/products"
          className="mt-6 inline-block rounded-xl bg-white px-5 py-3 font-semibold text-gray-900 hover:bg-gray-200"
        >
          Back to products
        </Link>
      </main>
    );
  }

  const formattedPrice = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(product.price);

  const hasDiscount =
    product.compareAtPrice !== undefined &&
    product.compareAtPrice > product.price;

  const formattedOriginalPrice = hasDiscount
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(product.compareAtPrice!)
    : null;

  function handleAddToCart() {
    if (!product) return;

    if (product.stock < 1) return;

    addToCart(product, quantity);
    setAddedToCart(true);
  }

  return (
    <main className="min-h-screen bg-gray-900 px-6 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/products"
          className="mb-8 inline-flex text-sm text-gray-400 transition hover:text-white"
        >
          ← Back to products
        </Link>

        <div className="grid gap-10 md:grid-cols-2">
          {/* Product image */}
          <div className="relative flex min-h-96 items-center justify-center overflow-hidden rounded-2xl border border-gray-700 bg-gray-800">
            {hasDiscount && (
              <span className="absolute left-5 top-5 rounded-full bg-red-950 px-4 py-2 text-sm font-semibold text-red-400">
                Sale
              </span>
            )}

            {!imageFailed && product.images?.[0] ? (
              <img
                src={product.images[0]}
                alt={product.name}
                className="max-h-125 w-full object-contain p-8"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div className="text-center text-gray-400">
                <div className="mb-3 text-6xl">📦</div>
                <p>Image unavailable</p>
              </div>
            )}
          </div>

          {/* Product information */}
          <div className="flex flex-col">
            <p className="text-sm uppercase tracking-widest text-gray-400">
              {product.category}
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              {product.name}
            </h1>

            {product.brand && (
              <p className="mt-3 text-gray-400">Brand: {product.brand}</p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-bold">{formattedPrice}</span>

              {hasDiscount && formattedOriginalPrice && (
                <span className="text-lg text-gray-500 line-through">
                  {formattedOriginalPrice}
                </span>
              )}
            </div>

            <div className="mt-6 border-y border-gray-700 py-5">
              <p className="leading-7 text-gray-300">{product.description}</p>
            </div>

            <div className="mt-6 space-y-4 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-gray-400">Availability</span>

                <span
                  className={
                    product.stock > 0
                      ? "font-medium text-green-500"
                      : "font-medium text-red-500"
                  }
                >
                  {product.stock > 0
                    ? `${product.stock} in stock`
                    : "Out of stock"}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-gray-400">SKU</span>
                <span>{product.sku}</span>
              </div>

              {product.tags?.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-2 text-gray-400">Tags</span>

                  {product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-gray-800 px-3 py-1 text-xs text-gray-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Quantity selector */}
            <div className="mt-8">
              <p className="mb-3 text-sm font-medium text-gray-300">Quantity</p>

              <div className="inline-flex items-center overflow-hidden rounded-xl border border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setQuantity((current) => Math.max(1, current - 1));
                    setAddedToCart(false);
                  }}
                  disabled={quantity <= 1 || product.stock < 1}
                  className="h-11 w-12 text-xl transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  −
                </button>

                <span className="flex h-11 min-w-12 items-center justify-center border-x border-gray-700 px-4 font-medium">
                  {quantity}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setQuantity((current) =>
                      Math.min(product.stock, current + 1),
                    );
                    setAddedToCart(false);
                  }}
                  disabled={quantity >= product.stock}
                  className="h-11 w-12 text-xl transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>

            {/* Add to cart */}
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={product.stock < 1}
              className="mt-5 w-full rounded-xl bg-white px-6 py-4 font-semibold text-gray-900 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:bg-gray-700 disabled:text-gray-400"
            >
              {product.stock < 1 ? "Out of Stock" : "Add to Cart"}
            </button>

            {addedToCart && (
              <p className="mt-3 text-sm font-medium text-green-500">
                ✓ Added {quantity} item(s) to your cart.
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
