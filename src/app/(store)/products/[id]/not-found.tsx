import Link from "next/link";

export default function ProductNotFound() {
  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-gray-900 px-6 text-white">
      <div className="w-full max-w-lg text-center">
        <div className="mb-5 text-6xl">404</div>

        <h1 className="text-3xl font-bold">Product Not Found</h1>

        <p className="mt-3 text-gray-400">
          Sorry, this product does not exist or is no longer available.
        </p>

        <Link
          href="/products"
          className="mt-7 inline-block rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-500"
        >
          Browse Products
        </Link>
      </div>
    </main>
  );
}
