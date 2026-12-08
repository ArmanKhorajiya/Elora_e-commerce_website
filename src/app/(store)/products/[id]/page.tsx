import { Suspense } from "react";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";

import ProductDetailsRoute from "./ProductDetailsRoute";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateStaticParams() {
  await connectDB();

  const products = await Product.find({ isActive: true }).select("_id").lean();

  return products.map((product) => ({
    id: product._id.toString(),
  }));
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense
      fallback={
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
      }
    >
      <ProductDetailsRoute params={params} />
    </Suspense>
  );
}
