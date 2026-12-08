import Link from "next/link";

export default function OrderNotFound() {
  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-zinc-950 px-6 text-white">
      <div className="w-full max-w-lg text-center">
        <div className="mb-5 text-6xl">📦</div>

        <h1 className="text-3xl font-bold">Order Not Found</h1>

        <p className="mt-3 text-zinc-400">
          This order does not exist or you do not have permission to view it.
        </p>

        <Link
          href="/orders"
          className="mt-7 inline-block rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-500"
        >
          Back to My Orders
        </Link>
      </div>
    </main>
  );
}
