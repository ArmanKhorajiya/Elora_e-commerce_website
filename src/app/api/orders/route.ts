import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { authenticateApiRequest } from "@/lib/auth/api-auth";
import { createOrderSchema } from "@/lib/validations/order";

// POST: Create a new order
export async function POST(request: NextRequest) {
  const auth = await authenticateApiRequest(request);

  if ("response" in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();

    const validation = createOrderSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          message: "Invalid order details",
          errors: validation.error.flatten(),
        },
        { status: 400 },
      );
    }

    await connectDB();

    const { items, shippingAddress } = validation.data;

    // Combine duplicate product IDs.
    const quantityMap = new Map<string, number>();

    for (const item of items) {
      const currentQuantity = quantityMap.get(item.productId) ?? 0;

      quantityMap.set(item.productId, currentQuantity + item.quantity);
    }

    const productIds = [...quantityMap.keys()];

    const session = await mongoose.startSession();

    let createdOrder: mongoose.Document | null = null;

    try {
      await session.withTransaction(async () => {
        const products = await Product.find({
          _id: {
            $in: productIds.map((id) => new mongoose.Types.ObjectId(id)),
          },
          isActive: true,
        }).session(session);

        if (products.length !== productIds.length) {
          throw new Error("One or more products are unavailable");
        }

        const productMap = new Map(
          products.map((product) => [product._id.toString(), product]),
        );

        const orderItems = [];
        let totalAmount = 0;

        for (const [productId, quantity] of quantityMap) {
          const product = productMap.get(productId);

          if (!product) {
            throw new Error("Product not found");
          }

          if (product.stock < quantity) {
            throw new Error(`Insufficient stock for ${product.name}`);
          }

          const price = product.price;

          totalAmount += price * quantity;

          orderItems.push({
            product: product._id,
            name: product.name,
            price,
            quantity,
            image: product.images[0] ?? "",
          });
        }

        // Decrease stock safely.
        for (const [productId, quantity] of quantityMap) {
          const result = await Product.updateOne(
            {
              _id: productId,
              isActive: true,
              stock: { $gte: quantity },
            },
            {
              $inc: { stock: -quantity },
            },
            { session },
          );

          if (result.modifiedCount !== 1) {
            throw new Error("Stock changed during checkout. Please try again.");
          }
        }

        const userId = new mongoose.Types.ObjectId(auth.user.id);

        const [order] = await Order.create(
          [
            {
              user: userId,
              items: orderItems,
              shippingAddress,
              totalAmount: Math.round(totalAmount * 100) / 100,
              status: "pending",

              // Record the initial order status.
              statusHistory: [
                {
                  status: "pending",
                  changedBy: userId,
                  role: "user",
                  changedAt: new Date(),
                },
              ],
            },
          ],
          { session },
        );

        createdOrder = order;
      });
    } finally {
      await session.endSession();
    }

    if (!createdOrder) {
      return NextResponse.json(
        { message: "Order could not be created" },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        message: "Order placed successfully",
        order: createdOrder,
      },
      { status: 201 },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create order";

    const isExpectedError =
      message.includes("unavailable") ||
      message.includes("Insufficient stock") ||
      message.includes("Stock changed") ||
      message.includes("Product not found");

    return NextResponse.json(
      { message },
      { status: isExpectedError ? 400 : 500 },
    );
  }
}

// GET: Fetch logged-in user's order history
export async function GET(request: NextRequest) {
  const auth = await authenticateApiRequest(request);

  if ("response" in auth) {
    return auth.response;
  }

  try {
    await connectDB();

    const { searchParams } = new URL(request.url);

    const page = Math.max(1, Number(searchParams.get("page")) || 1);

    const limit = Math.min(
      20,
      Math.max(1, Number(searchParams.get("limit")) || 10),
    );

    const skip = (page - 1) * limit;

    const userId = new mongoose.Types.ObjectId(auth.user.id);

    const [orders, totalOrders] = await Promise.all([
      Order.find({ user: userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Order.countDocuments({ user: userId }),
    ]);

    return NextResponse.json({
      orders,
      pagination: {
        page,
        limit,
        totalOrders,
        totalPages: Math.ceil(totalOrders / limit),
      },
    });
  } catch (error) {
    console.error("Get orders error:", error);

    return NextResponse.json(
      { message: "Failed to fetch orders" },
      { status: 500 },
    );
  }
}
