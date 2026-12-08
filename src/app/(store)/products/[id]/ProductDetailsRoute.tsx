import mongoose from "mongoose";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";

import ProductDetailsClient from "./ProductDetailsClient";

type ProductDetailsRouteProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductDetailsRoute({
  params,
}: ProductDetailsRouteProps) {
  // Wait for an incoming request before accessing dynamic data.
  await connection();

  const { id } = await params;

  // Invalid product ID
  if (!mongoose.isValidObjectId(id)) {
    notFound();
  }

  await connectDB();

  // Check whether the product exists and is active.
  const product = await Product.findOne({
    _id: id,
    isActive: true,
  })
    .select("_id")
    .lean();

  // Product does not exist or has been deactivated.
  if (!product) {
    notFound();
  }

  return <ProductDetailsClient id={id} />;
}
