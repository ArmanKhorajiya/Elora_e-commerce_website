"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

import { useWishlist } from "@/content/WishlistContext";
import ProductCard from "@/components/products/ProductCard";
import type { Product } from "@/types/product";

export default function WishlistPage() {
  const { wishlistIds } = useWishlist();
  const { data: session } = useSession();

  const isAdmin = session?.user?.role === "admin";

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const wishlistKey = wishlistIds.join(",");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchWishlistProducts() {
      const ids = wishlistKey ? wishlistKey.split(",") : [];

      if (ids.length === 0) {
        setProducts([]);
        setLoading(false);
        setError("");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const results = await Promise.all(
          ids.map(async (id) => {
            const response = await fetch(`/api/products/${id}`, {
              signal: controller.signal,
            });

            if (!response.ok) {
              return null;
            }

            const data = await response.json();
            return (data.product ?? data) as Product;
          }),
        );

        if (!controller.signal.aborted) {
          setProducts(results.filter((product) => product !== null));
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError("Unable to load your wishlist.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchWishlistProducts();

    return () => {
      controller.abort();
    };
  }, [wishlistKey]);

  return (
    <main className="min-h-screen bg-gray-950 px-6 pt-0 pb-10 text-white">
      <div className="mx-auto max-w-7xl">
        <Link
          href={isAdmin ? "/admin" : "/products"}
          className="mb-8 inline-flex text-sm text-gray-400 transition hover:text-white"
        >
          ← Back
        </Link>

        <div className="mb-10">
          <h1 className="text-3xl font-bold sm:text-4xl">My Wishlist</h1>

          <p className="mt-3 text-gray-400">
            Products you have saved for later.
          </p>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-96 animate-pulse rounded-2xl bg-gray-800"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-900 bg-red-950/30 p-6 text-red-300">
            {error}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-gray-800 bg-gray-900 p-10 text-center">
            <div className="mb-4 text-5xl">♡</div>

            <h2 className="text-xl font-semibold">Your wishlist is empty</h2>

            <p className="mt-3 text-gray-400">
              Save products by clicking the heart icon.
            </p>

            <Link
              href="/products"
              className="mt-6 inline-block rounded-xl bg-white px-5 py-3 font-semibold text-gray-900 transition hover:bg-gray-200"
            >
              Explore products
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-6 text-sm text-gray-400">
              {products.length} saved{" "}
              {products.length === 1 ? "product" : "products"}
            </p>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
