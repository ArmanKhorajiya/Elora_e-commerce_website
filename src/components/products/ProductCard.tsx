"use client";

import { useState } from "react";
import Link from "next/link";

import type { Product } from "@/types/product";
import { useWishlist } from "@/content/WishlistContext";

type ProductCardProps = {
  product: Product;
};

export default function ProductCard({ product }: ProductCardProps) {
  const [imageFailed, setImageFailed] = useState(false);

  const { isWishlisted, toggleWishlist } = useWishlist();

  const wishlisted = isWishlisted(product._id);

  const hasDiscount =
    product.compareAtPrice !== undefined &&
    product.compareAtPrice > product.price;

  const formattedPrice = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(product.price);

  const formattedOriginalPrice = product.compareAtPrice
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(product.compareAtPrice)
    : null;

  return (
    <article className="group overflow-hidden rounded-2xl border border-gray-700 bg-gray-900 transition hover:-translate-y-1 hover:border-gray-500 hover:shadow-xl">
      <div className="relative">
        <Link href={`/products/${product._id}`} className="block">
          <div className="relative flex h-60 items-center justify-center bg-gray-800">
            {hasDiscount && (
              <span className="absolute left-3 top-3 z-10 rounded-full bg-red-950 px-3 py-1 text-xs font-semibold text-red-400">
                Sale
              </span>
            )}

            {!imageFailed && product.images?.[0] ? (
              <img
                src={product.images[0]}
                alt={product.name}
                className="h-full w-full object-contain p-4"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div className="text-center text-gray-400">
                <div className="mb-2 text-4xl">📦</div>
                <p className="text-sm">Image unavailable</p>
              </div>
            )}
          </div>
        </Link>

        <button
          type="button"
          onClick={() => toggleWishlist(product._id)}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          title={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-gray-700 bg-gray-950/90 text-xl transition hover:scale-110"
        >
          <span className={wishlisted ? "text-red-500" : "text-gray-300"}>
            {wishlisted ? "♥" : "♡"}
          </span>
        </button>
      </div>

      <Link href={`/products/${product._id}`} className="block bg-gray-950 p-5">
        <p className="text-xs uppercase tracking-wider text-gray-400">
          {product.category}
        </p>

        <h2 className="mt-3 text-lg font-semibold text-white transition group-hover:text-gray-300">
          {product.name}
        </h2>

        {product.brand && (
          <p className="mt-2 text-sm text-gray-400">{product.brand}</p>
        )}

        <div className="mt-4 flex items-center gap-2">
          <span className="text-xl font-bold text-white">{formattedPrice}</span>

          {hasDiscount && formattedOriginalPrice && (
            <span className="text-sm text-gray-500 line-through">
              {formattedOriginalPrice}
            </span>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-gray-800 pt-4">
          <span
            className={`text-sm ${
              product.stock > 0 ? "text-green-500" : "text-red-500"
            }`}
          >
            {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
          </span>

          <span className="text-xs text-gray-500">SKU: {product.sku}</span>
        </div>
      </Link>
    </article>
  );
}
