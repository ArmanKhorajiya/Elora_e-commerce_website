"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

import type { Product } from "@/types/product";
import { useCart } from "@/content/CartContext";

interface ProductDetailsClientProps {
  id: string;
}

interface ProductReview {
  _id: string;
  user:
    | {
        name?: string;
        email?: string;
      }
    | string
    | null;
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export default function ProductDetailsClient({
  id,
}: ProductDetailsClientProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState("");
  const [variantError, setVariantError] = useState("");
  const [addedToCart, setAddedToCart] = useState(false);

  const { addToCart } = useCart();
  const { data: session, status } = useSession();

  const isAdmin = status === "authenticated" && session?.user?.role === "admin";

  const canShop =
    status === "unauthenticated" || (status === "authenticated" && !isAdmin);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProduct() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`/api/products/${id}`, {
          signal: controller.signal,
          cache: "no-store",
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
        setSelectedVariant("");
        setVariantError("");
        setAddedToCart(false);
        setSelectedImageIndex(0);
        setImageFailed(false);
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

  useEffect(() => {
    const controller = new AbortController();

    async function fetchReviews() {
      try {
        setReviewsLoading(true);

        const response = await fetch(`/api/products/${id}/reviews`, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Failed to load customer reviews");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setReviews(data.reviews || []);
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        if (!controller.signal.aborted) {
          setReviews([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setReviewsLoading(false);
        }
      }
    }

    fetchReviews();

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
          href={isAdmin ? "/admin/products" : "/products"}
          className="mt-6 inline-block rounded-xl bg-white px-5 py-3 font-semibold text-gray-900 hover:bg-gray-200"
        >
          {isAdmin ? "Back to Manage Products" : "Back to products"}
        </Link>
      </main>
    );
  }

  const productImages = product.images?.filter(Boolean) || [];
  const selectedImage = productImages[selectedImageIndex];
  const productVariants = product.variants?.filter(Boolean) || [];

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

  const averageRating = product.rating ?? 0;
  const totalReviews = product.numReviews ?? reviews.length;

  function handleAddToCart() {
    if (!product || !canShop || product.stock < 1) return;

    if (productVariants.length > 0 && !selectedVariant) {
      setVariantError("Please select a variant before adding to cart.");
      return;
    }

    setVariantError("");
    addToCart(product, quantity, selectedVariant);
    setAddedToCart(true);
  }

  function getReviewerName(user: ProductReview["user"]) {
    if (!user) return "Customer";

    if (typeof user === "string") return user;

    return user.name || user.email || "Customer";
  }

  function formatReviewDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function selectImage(index: number) {
    setSelectedImageIndex(index);
    setImageFailed(false);
  }

  return (
    <main className="min-h-screen bg-gray-900 px-6 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <Link
          href={isAdmin ? "/admin/products" : "/products"}
          className="mb-8 inline-flex text-sm text-gray-400 transition hover:text-white"
        >
          {isAdmin ? "← Back to Manage Products" : "← Back to products"}
        </Link>

        <div className="grid gap-10 md:grid-cols-2">
          {/* Product image gallery */}
          <div>
            <div className="relative flex min-h-96 items-center justify-center overflow-hidden rounded-2xl border border-gray-700 bg-gray-800">
              {hasDiscount && (
                <span className="absolute left-5 top-5 z-10 rounded-full bg-red-950 px-4 py-2 text-sm font-semibold text-red-400">
                  Sale
                </span>
              )}

              {!imageFailed && selectedImage ? (
                <img
                  src={selectedImage}
                  alt={`${product.name} - Image ${selectedImageIndex + 1}`}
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

            {productImages.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-3">
                {productImages.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => selectImage(index)}
                    aria-label={`View product image ${index + 1}`}
                    aria-pressed={selectedImageIndex === index}
                    className={`flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border-2 bg-gray-800 transition ${
                      selectedImageIndex === index
                        ? "border-indigo-500 ring-2 ring-indigo-500/30"
                        : "border-gray-700 hover:border-gray-400"
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} thumbnail ${index + 1}`}
                      className="h-full w-full object-contain p-1"
                    />
                  </button>
                ))}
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

            {/* Product rating */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-lg tracking-wide text-yellow-400">
                {"★".repeat(Math.round(averageRating))}
                <span className="text-gray-600">
                  {"★".repeat(5 - Math.round(averageRating))}
                </span>
              </span>

              <span className="text-sm font-medium">
                {averageRating.toFixed(1)} / 5
              </span>

              <a
                href="#customer-reviews"
                className="text-sm text-gray-400 underline underline-offset-4 hover:text-white"
              >
                ({totalReviews} reviews)
              </a>
            </div>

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

            {/* Shopping controls are only available to customers */}
            {canShop && (
              <>
                {productVariants.length > 0 && (
                  <div className="mt-8">
                    <label
                      htmlFor="product-variant"
                      className="mb-3 block text-sm font-medium text-gray-300"
                    >
                      Select Variant
                    </label>

                    <select
                      id="product-variant"
                      value={selectedVariant}
                      onChange={(event) => {
                        setSelectedVariant(event.target.value);
                        setVariantError("");
                        setAddedToCart(false);
                      }}
                      className="w-full rounded-xl border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="">Choose an option</option>
                      {productVariants.map((variant) => (
                        <option key={variant} value={variant}>
                          {variant}
                        </option>
                      ))}
                    </select>

                    {variantError && (
                      <p role="alert" className="mt-2 text-sm text-red-400">
                        {variantError}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-8">
                  <p className="mb-3 text-sm font-medium text-gray-300">
                    Quantity
                  </p>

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
              </>
            )}

            {isAdmin && (
              <div className="mt-8 rounded-xl border border-gray-700 bg-gray-800 p-4">
                <p className="font-medium text-white">Admin product preview</p>
                <p className="mt-1 text-sm text-gray-400">
                  Shopping and checkout are not available for administrator
                  accounts.
                </p>

                <Link
                  href="/admin/products"
                  className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  Manage Products
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Customer reviews */}
        <section
          id="customer-reviews"
          className="mt-16 border-t border-gray-700 pt-10"
        >
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-bold">Customer Reviews</h2>
              <p className="mt-2 text-sm text-gray-400">
                Feedback from customers who purchased this product.
              </p>
            </div>

            <div className="rounded-xl border border-gray-700 bg-gray-800 px-5 py-3">
              <p className="text-2xl font-bold text-yellow-400">
                ★ {averageRating.toFixed(1)}
              </p>
              <p className="text-xs text-gray-400">
                Based on {totalReviews} reviews
              </p>
            </div>
          </div>

          {reviewsLoading ? (
            <div className="rounded-xl border border-gray-700 bg-gray-800 p-6 text-center text-gray-400">
              Loading customer reviews...
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-xl border border-gray-700 bg-gray-800 p-8 text-center">
              <p className="text-gray-300">No reviews yet.</p>
              <p className="mt-2 text-sm text-gray-500">
                Be the first customer to share your experience after purchasing
                this product.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <article
                  key={review._id}
                  className="rounded-xl border border-gray-700 bg-gray-800 p-5 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <p className="font-semibold">
                        {getReviewerName(review.user)}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {formatReviewDate(review.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="tracking-wide text-yellow-400">
                        {"★".repeat(Math.max(0, Math.min(5, review.rating)))}
                        <span className="text-gray-600">
                          {"★".repeat(
                            5 - Math.max(0, Math.min(5, review.rating)),
                          )}
                        </span>
                      </span>

                      {review.isVerifiedPurchase && (
                        <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-400">
                          Verified Purchase
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray-300">
                    {review.comment}
                  </p>
                </article>
              ))}
            </div>
          )}

          <p className="mt-6 text-sm text-gray-500">
            Have you purchased this product? You can submit your review from
            your delivered order in{" "}
            <Link
              href="/orders"
              className="font-medium text-white underline underline-offset-4 hover:text-gray-300"
            >
              My Orders
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
