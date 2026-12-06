import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth/get-user";
import Cart from "@/models/Cart";
import Product from "@/models/Product";

type CartMode = "merge" | "replace";

type IncomingCartItem = {
  productId: string;
  variant: string;
  quantity: number;
};

type CartQuantity = {
  productId: string;
  variant: string;
  quantity: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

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

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please login to access your cart." },
        { status: 401 },
      );
    }

    await connectDB();

    const cart = await Cart.findOne({ user: user.id });

    if (!cart || cart.items.length === 0) {
      return NextResponse.json({ cartItems: [] });
    }

    const productIds = [
      ...new Set(cart.items.map((item) => item.product.toString())),
    ];

    const products = await Product.find({
      _id: { $in: productIds },
      isActive: true,
    });

    const cartItems = serializeCartItems(cart.items, products);

    return NextResponse.json({ cartItems });
  } catch (error) {
    console.error("Get cart error:", error);

    return NextResponse.json(
      { message: "Unable to fetch your cart." },
      { status: 500 },
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please login to update your cart." },
        { status: 401 },
      );
    }

    const body: unknown = await request.json().catch(() => null);

    if (
      !isRecord(body) ||
      (body.mode !== "merge" && body.mode !== "replace") ||
      !Array.isArray(body.items)
    ) {
      return NextResponse.json(
        { message: "Invalid cart data." },
        { status: 400 },
      );
    }

    const mode = body.mode as CartMode;
    const incomingItems: IncomingCartItem[] = [];

    for (const item of body.items) {
      if (
        !isRecord(item) ||
        typeof item.productId !== "string" ||
        !mongoose.isValidObjectId(item.productId) ||
        (item.variant !== undefined && typeof item.variant !== "string") ||
        typeof item.quantity !== "number" ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return NextResponse.json(
          { message: "Invalid cart item." },
          { status: 400 },
        );
      }

      incomingItems.push({
        productId: item.productId,
        variant: typeof item.variant === "string" ? item.variant.trim() : "",
        quantity: item.quantity,
      });
    }

    await connectDB();

    const quantityMap = new Map<string, CartQuantity>();

    // Keep existing database items when merging.
    if (mode === "merge") {
      const existingCart = await Cart.findOne({ user: user.id });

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
      { user: user.id },
      { $set: { items: databaseItems } },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      },
    );

    const cartItems = serializeCartItems(savedCart?.items ?? [], products);

    return NextResponse.json({
      message: "Cart synchronized successfully.",
      cartItems,
    });
  } catch (error) {
    console.error("Update cart error:", error);

    return NextResponse.json(
      { message: "Unable to update your cart." },
      { status: 500 },
    );
  }
}
