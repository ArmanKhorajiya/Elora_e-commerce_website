"use client";
import Image from "next/image";
import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

import type { Product } from "@/types/product";
import { useWishlist } from "@/content/WishlistContext";
import { useCart } from "@/content/CartContext";

type ProductCardProps = {
  product: Product;
};

export default function ProductCard({ product }: ProductCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState("");
  const [addedToCart, setAddedToCart] = useState(false);
  const [variantError, setVariantError] = useState("");

  const { isWishlisted, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { data: session } = useSession();

  const isAdmin = session?.user?.role === "admin";
  const isLoggedIn = Boolean(session?.user);
  const wishlisted = isWishlisted(product._id);
  const productVariants = product.variants?.filter(Boolean) || [];

  const hasDiscount =
    product.compareAtPrice !== undefined &&
    product.compareAtPrice > product.price;

  const discountPercentage = hasDiscount
    ? Math.round(
        ((product.compareAtPrice! - product.price) / product.compareAtPrice!) *
          100,
      )
    : 0;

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

  function handleAddToCart() {
    if (product.stock < 1) return;

    if (productVariants.length > 0 && !selectedVariant) {
      setVariantError("Please select a variant first.");
      return;
    }

    setVariantError("");
    addToCart(product, 1, selectedVariant);
    setAddedToCart(true);
  }

  return (
    <article className="group overflow-hidden rounded-2xl border border-gray-700 bg-gray-900 transition hover:-translate-y-1 hover:border-gray-500 hover:shadow-xl">
      <div className="relative">
        <Link href={`/products/${product._id}`} className="block">
          <div className="relative flex h-60 items-center justify-center bg-gray-800">
            {hasDiscount && (
              <span className="absolute left-3 top-3 z-10 rounded-full bg-red-950 px-3 py-1 text-xs font-semibold text-red-400">
                {`Sale ${discountPercentage}% OFF`}
              </span>
            )}

            {!imageFailed && product.images?.[0] ? (
              <Image
                src={product.images[0]}
                alt={product.name}
                width={600}
                height={600}
                unoptimized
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

      {isLoggedIn && (
        <div className="space-y-3 border-t border-gray-800 bg-gray-950 p-5">
          {productVariants.length > 0 && (
            <div>
              <label
                htmlFor={`variant-${product._id}`}
                className="mb-2 block text-xs font-medium text-gray-400"
              >
                Select Variant
              </label>

              <select
                id={`variant-${product._id}`}
                value={selectedVariant}
                onChange={(event) => {
                  setSelectedVariant(event.target.value);
                  setVariantError("");
                  setAddedToCart(false);
                }}
                className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
              >
                <option value="">Choose a variant</option>
                {productVariants.map((variant) => (
                  <option key={variant} value={variant}>
                    {variant}
                  </option>
                ))}
              </select>
            </div>
          )}

          {variantError && (
            <p role="alert" className="text-xs text-red-400">
              {variantError}
            </p>
          )}

          <div
            className={`grid ${isAdmin ? "grid-cols-2" : "grid-cols-1"} gap-2`}
          >
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={product.stock < 1}
              className="rounded-lg bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {product.stock < 1 ? "Out of Stock" : "Add to Cart"}
            </button>

            {isAdmin && (
              <Link
                href={`/admin/products/${product._id}/edit`}
                className="rounded-lg border border-gray-600 px-3 py-2.5 text-center text-xs font-semibold text-gray-200 transition hover:border-indigo-400 hover:text-indigo-400"
              >
                Manage Product
              </Link>
            )}
          </div>

          {addedToCart && (
            <p className="text-xs font-medium text-green-400">
              ✓ Added to cart
            </p>
          )}
        </div>
      )}
    </article>
  );
}
