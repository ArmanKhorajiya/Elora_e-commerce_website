"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";

import connectDB from "@/lib/mongodb";
import Cart from "@/models/Cart";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { getCurrentUser } from "@/lib/auth/get-user";
import { createOrderSchema } from "@/lib/validations/order";
import { createCheckoutOrderSchema } from "@/lib/validations/order";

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
    const user = await getCurrentUser();

    if (!user) {
      return {
        success: false,
        message: "Please login before placing your order.",
      };
    }

    const validation = createCheckoutOrderSchema.safeParse(input);

    if (!validation.success) {
      return {
        success: false,
        message: "Invalid shipping address. Please check your information.",
        fieldErrors: validation.error.flatten().fieldErrors,
      };
    }

    await connectDB();

    const { shippingAddress } = validation.data;
    const session = await mongoose.startSession();

    let createdOrderId: string | null = null;

    try {
      await session.withTransaction(async () => {
        // Always read the cart from MongoDB, never trust browser cart items.
        const cart = await Cart.findOne({ user: user.id }).session(session);

        if (!cart || cart.items.length === 0) {
          throw new Error("Your cart is empty. Add products before checkout.");
        }

        // Combine quantities by product ID and variant.
        const itemMap = new Map<
          string,
          {
            productId: string;
            variant: string;
            quantity: number;
          }
        >();

        const stockMap = new Map<string, number>();

        for (const item of cart.items) {
          const productId = item.product.toString();
          const variant = item.variant ?? "";
          const itemKey = JSON.stringify([productId, variant]);

          const existingItem = itemMap.get(itemKey);

          if (existingItem) {
            existingItem.quantity += item.quantity;
          } else {
            itemMap.set(itemKey, {
              productId,
              variant,
              quantity: item.quantity,
            });
          }

          stockMap.set(
            productId,
            (stockMap.get(productId) ?? 0) + item.quantity,
          );
        }

        const productIds = [...stockMap.keys()];

        const products = await Product.find({
          _id: {
            $in: productIds.map((id) => new mongoose.Types.ObjectId(id)),
          },
          isActive: true,
        }).session(session);

        if (products.length !== productIds.length) {
          throw new Error("One or more products in your cart are unavailable.");
        }

        const productMap = new Map(
          products.map((product) => [product._id.toString(), product]),
        );

        const orderItems = [];
        let totalAmount = 0;

        // Validate variants and calculate prices using database products.
        for (const item of itemMap.values()) {
          const product = productMap.get(item.productId);

          if (!product) {
            throw new Error("Product not found.");
          }

          if (product.variants.length > 0) {
            if (!item.variant) {
              throw new Error(`Please select a variant for ${product.name}.`);
            }

            if (!product.variants.includes(item.variant)) {
              throw new Error(`Invalid variant selected for ${product.name}.`);
            }
          } else if (item.variant) {
            throw new Error(
              `${product.name} does not have selectable variants.`,
            );
          }

          totalAmount += product.price * item.quantity;

          orderItems.push({
            product: product._id,
            name: product.name,
            variant: item.variant,
            price: product.price,
            quantity: item.quantity,
            image: product.images[0] ?? "",
          });
        }

        // Check total stock required across all variants of each product.
        for (const [productId, quantity] of stockMap) {
          const product = productMap.get(productId);

          if (!product || product.stock < quantity) {
            throw new Error(
              `Insufficient stock for ${product?.name ?? "product"}.`,
            );
          }
        }

        // Decrease stock safely inside the transaction.
        for (const [productId, quantity] of stockMap) {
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

        // Clear the database cart only after the order is created.
        await Cart.updateOne(
          { _id: cart._id },
          { $set: { items: [] } },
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

    revalidatePath("/cart");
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
      message.includes("cart is empty") ||
      message.includes("unavailable") ||
      message.includes("Insufficient stock") ||
      message.includes("Stock changed") ||
      message.includes("Product not found") ||
      message.includes("variant");

    console.error("Create order action error:", error);

    return {
      success: false,
      message: isExpectedError
        ? message
        : "Failed to place your order. Please try again.",
    };
  }
}
