import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth/get-user";
import Cart from "@/models/Cart";
import Product from "@/models/Product";

type CartMode = "merge" | "replace";

type IncomingCartItem = {
  productId: string;
  quantity: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function serializeCartItems(
  cartItems: { product: mongoose.Types.ObjectId; quantity: number }[],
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
          brand: product.brand,
          sku: product.sku,
          stock: product.stock,
          tags: product.tags,
          isActive: product.isActive,
          rating: product.rating,
          numReviews: product.numReviews,
          createdAt: new Date(product.createdAt).toISOString(),
          updatedAt: new Date(product.updatedAt).toISOString(),
        },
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
        quantity: item.quantity,
      });
    }

    await connectDB();

    const quantityMap = new Map<string, number>();

    // When merging, start with the existing database cart.
    if (mode === "merge") {
      const existingCart = await Cart.findOne({ user: user.id });

      for (const item of existingCart?.items ?? []) {
        const productId = item.product.toString();

        quantityMap.set(
          productId,
          (quantityMap.get(productId) ?? 0) + item.quantity,
        );
      }
    }

    // Add incoming guest items or replace the current cart.
    if (mode === "replace") {
      quantityMap.clear();
    }

    for (const item of incomingItems) {
      quantityMap.set(
        item.productId,
        (quantityMap.get(item.productId) ?? 0) + item.quantity,
      );
    }

    const productIds = [...quantityMap.keys()];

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

    const databaseItems = [...quantityMap.entries()].flatMap(
      ([productId, quantity]) => {
        const product = productMap.get(productId);

        if (!product || product.stock < 1) {
          return [];
        }

        return [
          {
            product: product._id,
            quantity: Math.min(quantity, product.stock),
          },
        ];
      },
    );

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
