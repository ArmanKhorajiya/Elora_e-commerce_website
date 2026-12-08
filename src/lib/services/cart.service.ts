import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Cart from "@/models/Cart";
import Product from "@/models/Product";

export type CartMode = "merge" | "replace";

export type IncomingCartItem = {
  productId: string;
  variant: string;
  quantity: number;
};

type CartQuantity = {
  productId: string;
  variant: string;
  quantity: number;
};

function getCartKey(productId: string, variant: string) {
  return JSON.stringify([productId, variant]);
}

function serializeCartItems(
  cartItems: {
    product: mongoose.Types.ObjectId;
    variant?: string;
    quantity: number;
  }[],
  products: Awaited<ReturnType<typeof Product.find>>,
) {
  const productMap = new Map(
    products.map((product) => [product._id.toString(), product]),
  );

  return cartItems.flatMap((item) => {
    const product = productMap.get(item.product.toString());

    if (!product || !product.isActive || product.stock < 1) {
      return [];
    }

    return [
      {
        product: {
          _id: product._id.toString(),
          name: product.name,
          slug: product.slug,
          description: product.description,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          images: product.images,
          category: product.category,
          subCategory: product.subCategory,
          brand: product.brand,
          sku: product.sku,
          stock: product.stock,
          tags: product.tags,
          variants: product.variants ?? [],
          isActive: product.isActive,
          rating: product.rating,
          numReviews: product.numReviews,
          createdAt: new Date(product.createdAt).toISOString(),
          updatedAt: new Date(product.updatedAt).toISOString(),
        },
        variant: item.variant ?? "",
        quantity: Math.min(item.quantity, product.stock),
      },
    ];
  });
}

export async function getUserCart(userId: string) {
  await connectDB();

  const cart = await Cart.findOne({ user: userId });

  if (!cart || cart.items.length === 0) {
    return [];
  }

  const productIds = [
    ...new Set(cart.items.map((item) => item.product.toString())),
  ];

  const products = await Product.find({
    _id: { $in: productIds },
    isActive: true,
  });

  return serializeCartItems(cart.items, products);
}

export async function synchronizeUserCart(
  userId: string,
  mode: CartMode,
  incomingItems: IncomingCartItem[],
) {
  await connectDB();

  const quantityMap = new Map<string, CartQuantity>();

  // Keep existing database items when merging.
  if (mode === "merge") {
    const existingCart = await Cart.findOne({ user: userId });

    for (const item of existingCart?.items ?? []) {
      const productId = item.product.toString();
      const variant = item.variant ?? "";
      const key = getCartKey(productId, variant);
      const existing = quantityMap.get(key);

      quantityMap.set(key, {
        productId,
        variant,
        quantity: (existing?.quantity ?? 0) + item.quantity,
      });
    }
  }

  // Replace mode starts with an empty cart.
  if (mode === "replace") {
    quantityMap.clear();
  }

  // Merge incoming items by product ID and variant.
  for (const item of incomingItems) {
    const key = getCartKey(item.productId, item.variant);
    const existing = quantityMap.get(key);

    quantityMap.set(key, {
      productId: item.productId,
      variant: item.variant,
      quantity: (existing?.quantity ?? 0) + item.quantity,
    });
  }

  const productIds = [
    ...new Set([...quantityMap.values()].map((item) => item.productId)),
  ];

  const products = productIds.length
    ? await Product.find({
        _id: {
          $in: productIds.map((id) => new mongoose.Types.ObjectId(id)),
        },
        isActive: true,
      })
    : [];

  const productMap = new Map(
    products.map((product) => [product._id.toString(), product]),
  );

  // Stock is shared across all variants of the same product.
  const remainingStock = new Map(
    products.map((product) => [product._id.toString(), product.stock]),
  );

  const databaseItems = [...quantityMap.values()].flatMap((item) => {
    const product = productMap.get(item.productId);
    const availableStock = remainingStock.get(item.productId) ?? 0;

    if (!product || availableStock < 1) {
      return [];
    }

    const quantity = Math.min(item.quantity, availableStock);

    remainingStock.set(item.productId, availableStock - quantity);

    return [
      {
        product: product._id,
        variant: item.variant,
        quantity,
      },
    ];
  });

  const savedCart = await Cart.findOneAndUpdate(
    { user: userId },
    { $set: { items: databaseItems } },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    },
  );

  return serializeCartItems(savedCart?.items ?? [], products);
}
