"use client";

import { useEffect } from "react";

export default function ProductsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Products page error:", error);
  }, [error]);

  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-gray-50 px-6">
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <div className="mb-4 text-5xl">⚠️</div>

        <h1 className="text-2xl font-bold text-gray-900">
          Unable to Load Products
        </h1>

        <p className="mt-3 text-gray-600">
          Something went wrong while loading products. Please try again.
        </p>

        <button
          type="button"
          onClick={() => reset()}
          className="mt-7 rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-500"
        >
          Try Again
        </button>
      </div>
    </main>
  );
}
