"use client";

import { useEffect } from "react";

export default function AccountError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Account page error:", error);
  }, [error]);

  return (
    <main className="flex min-h-[60vh] items-center justify-center rounded-xl bg-gray-950 px-6 text-white">
      <div className="w-full max-w-lg rounded-2xl border border-gray-800 bg-gray-900 p-8 text-center">
        <div className="mb-4 text-5xl">⚠️</div>

        <h1 className="text-2xl font-bold text-white">
          Unable to Load Your Account
        </h1>

        <p className="mt-3 text-gray-400">
          Something went wrong while loading your account. Please try again.
        </p>

        <button
          type="button"
          onClick={() => reset()}
          className="mt-7 rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700"
        >
          Try Again
        </button>
      </div>
    </main>
  );
}
