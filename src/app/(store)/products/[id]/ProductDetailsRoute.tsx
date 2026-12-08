import mongoose from "mongoose";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import type { Product as ProductType } from "@/types/product";

import ProductDetailsClient from "./ProductDetailsClient";

type ProductDetailsRouteProps = {
  params: Promise<{ id: string }>;
};

async function getActiveProduct(id: string): Promise<ProductType | null> {
  "use cache";

  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 3600,
  });
  cacheTag("products");

  await connectDB();

  const product = await Product.findOne({
    _id: id,
    isActive: true,
  }).lean();

  if (!product) {
    return null;
  }

  return {
    ...product,
    _id: product._id.toString(),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  } as ProductType;
}

export default async function ProductDetailsRoute({
  params,
}: ProductDetailsRouteProps) {
  const { id } = await params;

  if (!mongoose.isValidObjectId(id)) {
    notFound();
  }

  const product = await getActiveProduct(id);

  if (!product) {
    notFound();
  }

  return <ProductDetailsClient id={id} initialProduct={product} />;
}
