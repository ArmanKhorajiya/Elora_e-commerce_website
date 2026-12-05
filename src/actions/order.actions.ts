"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";

import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { getCurrentUser } from "@/lib/auth/get-user";
import { createOrderSchema } from "@/lib/validations/order";

export type CreateOrderActionResult = {
  success: boolean;
  message: string;
  orderId?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export async function createOrderAction(
  input: unknown,
): Promise<CreateOrderActionResult> {
  try {
    // Authenticate the user on the server.
    const user = await getCurrentUser();

    if (!user) {
      return {
        success: false,
        message: "Please login before placing your order.",
      };
    }

    // Validate checkout data.
    const validation = createOrderSchema.safeParse(input);

    if (!validation.success) {
      return {
        success: false,
        message: "Invalid order details. Please check your information.",
        fieldErrors: validation.error.flatten().fieldErrors,
      };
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

    let createdOrderId: string | null = null;

    try {
      await session.withTransaction(async () => {
        const products = await Product.find({
          _id: {
            $in: productIds.map((id) => new mongoose.Types.ObjectId(id)),
          },
          isActive: true,
        }).session(session);

        if (products.length !== productIds.length) {
          throw new Error("One or more products are unavailable.");
        }

        const productMap = new Map(
          products.map((product) => [product._id.toString(), product]),
        );

        const orderItems = [];
        let totalAmount = 0;

        // Verify stock and calculate prices using database values.
        for (const [productId, quantity] of quantityMap) {
          const product = productMap.get(productId);

          if (!product) {
            throw new Error("Product not found.");
          }

          if (product.stock < quantity) {
            throw new Error(`Insufficient stock for ${product.name}.`);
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

        // Decrease stock safely inside the transaction.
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

        const userId = new mongoose.Types.ObjectId(user.id);

        const [order] = await Order.create(
          [
            {
              user: userId,
              items: orderItems,
              shippingAddress,
              totalAmount: Math.round(totalAmount * 100) / 100,
              status: "pending",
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

        createdOrderId = order._id.toString();
      });
    } finally {
      await session.endSession();
    }

    if (!createdOrderId) {
      return {
        success: false,
        message: "Order could not be created. Please try again.",
      };
    }

    revalidatePath("/orders");
    revalidatePath("/admin/orders");
    revalidatePath("/admin");

    return {
      success: true,
      message: "Order placed successfully.",
      orderId: createdOrderId,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create order.";

    const isExpectedError =
      message.includes("unavailable") ||
      message.includes("Insufficient stock") ||
      message.includes("Stock changed") ||
      message.includes("Product not found");

    console.error("Create order action error:", error);

    return {
      success: false,
      message: isExpectedError
        ? message
        : "Failed to place your order. Please try again.",
    };
  }
}
