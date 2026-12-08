"use client";

import { useEffect } from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin page error:", error);
  }, [error]);

  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-slate-50 px-6">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mb-4 text-5xl">⚠️</div>

        <h1 className="text-2xl font-bold text-slate-900">
          Unable to Load Admin Page
        </h1>

        <p className="mt-3 text-slate-600">
          Something went wrong while loading this page. Please try again.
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
