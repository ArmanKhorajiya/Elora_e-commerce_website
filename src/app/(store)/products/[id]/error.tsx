"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ProductDetailsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Product details error:", error);
  }, [error]);

  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-gray-900 px-6 text-white">
      <div className="w-full max-w-lg rounded-2xl border border-gray-800 bg-gray-900 p-8 text-center">
        <div className="mb-4 text-5xl">⚠️</div>

        <h1 className="text-2xl font-bold">Unable to Load Product</h1>

        <p className="mt-3 text-gray-400">
          Something went wrong while loading this product. Please try again.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-500"
          >
            Try Again
          </button>

          <Link
            href="/products"
            className="rounded-lg border border-gray-700 px-6 py-3 font-semibold text-gray-200 transition hover:bg-gray-800"
          >
            Browse Products
          </Link>
        </div>
      </div>
    </main>
  );
}
