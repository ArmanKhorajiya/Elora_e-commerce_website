"use client";

import { useParams } from "next/navigation";

import ProductDetailsClient from "./ProductDetailsClient";

export default function ProductDetailsRoute() {
  const params = useParams<{ id: string }>();

  return <ProductDetailsClient id={params.id} />;
}
