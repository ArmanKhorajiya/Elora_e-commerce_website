import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";

loadEnvConfig(process.cwd());

const products = [
  {
    name: "Samsung Galaxy S25 Smartphone",
    slug: "elora-samsung-galaxy-s25",
    description:
      "A premium smartphone for everyday communication, photography, entertainment, and productivity.",
    price: 74999,
    compareAtPrice: 79999,
    images: [
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
    ],
    category: "Electronics",
    subCategory: "Smartphones",
    brand: "Samsung",
    variants: ["Navy", "Silver"],
    sku: "ELORA-SAM-S25",
    stock: 15,
    tags: ["smartphone", "samsung", "mobile"],
    isActive: true,
    rating: 0,
    numReviews: 0,
  },
  {
    name: "Apple iPhone 16",
    slug: "elora-apple-iphone-16",
    description:
      "A modern smartphone designed for communication, photography, entertainment, and daily use.",
    price: 69900,
    compareAtPrice: 74900,
    images: [
      "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=900&q=80",
    ],
    category: "Electronics",
    subCategory: "Smartphones",
    brand: "Apple",
    variants: ["Black", "White"],
    sku: "ELORA-APP-IP16",
    stock: 12,
    tags: ["iphone", "apple", "smartphone"],
    isActive: true,
    rating: 0,
    numReviews: 0,
  },
  {
    name: "ASUS VivoBook 15 Laptop",
    slug: "elora-asus-vivobook-15",
    description:
      "A versatile laptop suitable for everyday computing, study, office work, and entertainment.",
    price: 54990,
    compareAtPrice: 59990,
    images: [
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80",
    ],
    category: "Electronics",
    subCategory: "Laptops",
    brand: "ASUS",
    variants: ["Silver"],
    sku: "ELORA-ASUS-VB15",
    stock: 18,
    tags: ["laptop", "asus", "computer"],
    isActive: true,
    rating: 0,
    numReviews: 0,
  },
  {
    name: "Lenovo IdeaPad Slim 5",
    slug: "elora-lenovo-ideapad-slim-5",
    description:
      "A slim laptop designed for productivity, learning, browsing, and everyday computing.",
    price: 67990,
    compareAtPrice: 72990,
    images: [
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80",
    ],
    category: "Electronics",
    subCategory: "Laptops",
    brand: "Lenovo",
    variants: ["Grey"],
    sku: "ELORA-LEN-SLIM5",
    stock: 10,
    tags: ["laptop", "lenovo", "computer"],
    isActive: true,
    rating: 0,
    numReviews: 0,
  },
  {
    name: "Sony Wireless Headphones",
    slug: "elora-sony-wireless-headphones",
    description:
      "Comfortable wireless headphones for music, entertainment, calls, and everyday listening.",
    price: 24990,
    compareAtPrice: 27990,
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
    ],
    category: "Electronics",
    subCategory: "Headphones",
    brand: "Sony",
    variants: ["Black"],
    sku: "ELORA-SONY-WH01",
    stock: 22,
    tags: ["headphones", "sony", "audio"],
    isActive: true,
    rating: 0,
    numReviews: 0,
  },
  {
    name: "JBL Portable Bluetooth Speaker",
    slug: "elora-jbl-portable-speaker",
    description:
      "A portable wireless speaker for enjoying music at home and during outdoor activities.",
    price: 9999,
    compareAtPrice: 11999,
    images: [
      "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80",
    ],
    category: "Electronics",
    subCategory: "Speakers",
    brand: "JBL",
    variants: ["Black", "Blue"],
    sku: "ELORA-JBL-SP01",
    stock: 30,
    tags: ["speaker", "jbl", "bluetooth", "audio"],
    isActive: true,
    rating: 0,
    numReviews: 0,
  },
  {
    name: "Logitech Wireless Computer Mouse",
    slug: "elora-logitech-wireless-mouse",
    description:
      "A wireless computer mouse designed for comfortable everyday navigation and productivity.",
    price: 8995,
    compareAtPrice: 9995,
    images: [
      "https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=80",
    ],
    category: "Electronics",
    subCategory: "Computer Accessories",
    brand: "Logitech",
    variants: ["Black"],
    sku: "ELORA-LOG-MX01",
    stock: 25,
    tags: ["mouse", "logitech", "computer-accessories"],
    isActive: true,
    rating: 0,
    numReviews: 0,
  },
  {
    name: "Samsung 27 Inch Monitor",
    slug: "elora-samsung-27-inch-monitor",
    description:
      "A modern desktop monitor for work, study, browsing, and everyday entertainment.",
    price: 18499,
    compareAtPrice: 20999,
    images: [
      "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80",
    ],
    category: "Electronics",
    subCategory: "Monitors",
    brand: "Samsung",
    variants: ["Black"],
    sku: "ELORA-SAM-MON27",
    stock: 9,
    tags: ["monitor", "samsung", "display"],
    isActive: true,
    rating: 0,
    numReviews: 0,
  },
  {
    name: "boAt Wireless Earbuds",
    slug: "elora-boat-wireless-earbuds",
    description:
      "Compact wireless earbuds for music, calls, podcasts, and everyday listening.",
    price: 1499,
    compareAtPrice: 1999,
    images: [
      "https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=900&q=80",
    ],
    category: "Electronics",
    subCategory: "Earbuds",
    brand: "boAt",
    variants: ["Black", "White"],
    sku: "ELORA-BOAT-EB01",
    stock: 40,
    tags: ["earbuds", "boat", "wireless", "audio"],
    isActive: true,
    rating: 0,
    numReviews: 0,
  },
  {
    name: "Apple Watch SE",
    slug: "elora-apple-watch-se",
    description:
      "A smartwatch for everyday convenience, notifications, activity tracking, and timekeeping.",
    price: 24900,
    compareAtPrice: 27900,
    images: [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
    ],
    category: "Electronics",
    subCategory: "Smartwatches",
    brand: "Apple",
    variants: ["Black", "Silver"],
    sku: "ELORA-APP-WSE",
    stock: 14,
    tags: ["watch", "apple", "smartwatch"],
    isActive: true,
    rating: 0,
    numReviews: 0,
  },
];

async function main() {
  const { default: connectDB } = await import("../src/lib/mongodb");
  const { default: Product } = await import("../src/models/Product");

  await connectDB();

  console.log("Connected to ELORA database.");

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
