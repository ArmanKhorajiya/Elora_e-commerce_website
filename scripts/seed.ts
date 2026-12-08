import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

loadEnvConfig(process.cwd());

interface ProductSeed {
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  images: string[];
  category: string;
  subCategory?: string;
  brand?: string;
  variants: string[];
  sku: string;
  stock: number;
  tags: string[];
  isActive: boolean;
  rating: number;
  numReviews: number;
}

async function main() {
  const productsPath = resolve(process.cwd(), "product.json");

  const fileContent = await readFile(productsPath, "utf-8");
  const products = JSON.parse(fileContent) as ProductSeed[];

  if (!Array.isArray(products) || products.length === 0) {
    throw new Error("product.json must contain a non-empty product array.");
  }

  const { default: connectDB } = await import("../src/lib/mongodb");
  const { default: Product } = await import("../src/models/Product");

  await connectDB();

  console.log("Connected to ELORA database.");
  console.log(`Found ${products.length} products in product.json.`);

  let inserted = 0;
  let skipped = 0;

  for (const product of products) {
    const existing = await Product.findOne({
      $or: [{ sku: product.sku }, { slug: product.slug }],
    });

    if (existing) {
      console.log(`Skipped existing product: ${product.name}`);
      skipped++;
      continue;
    }

    await Product.create(product);

    console.log(`Inserted: ${product.name}`);
    inserted++;
  }

  console.log("\nProduct insertion completed.");
  console.log(`Inserted: ${inserted}`);
  console.log(`Skipped: ${skipped}`);
  console.log(`Total processed: ${products.length}`);
}

main()
  .catch((error) => {
    console.error("Product insertion failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
