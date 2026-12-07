"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/get-user";
import { createOrderFromCart } from "@/lib/services/order.service";
import { createCheckoutOrderSchema } from "@/lib/validations/order";

export type CreateOrderActionResult = {
  success: boolean;
  message: string;
  orderId?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

function getCheckoutErrorMessage(error: unknown): string {
  const message =
    error instanceof Error ? error.message : "Failed to create order.";

  if (message === "CART_EMPTY") {
    return "Your cart is empty. Add products before checkout.";
  }

  if (message === "PRODUCT_UNAVAILABLE") {
    return "One or more products in your cart are unavailable.";
  }

  if (message === "PRODUCT_NOT_FOUND") {
    return "Product not found.";
  }

  if (message === "STOCK_CHANGED") {
    return "Stock changed during checkout. Please try again.";
  }

  if (message.startsWith("INSUFFICIENT_STOCK:")) {
    const productName = message.split(":")[1];
    return `Insufficient stock for ${productName}.`;
  }

  if (message.startsWith("VARIANT_REQUIRED:")) {
    const productName = message.split(":")[1];
    return `Please select a variant for ${productName}.`;
  }

  if (message.startsWith("INVALID_VARIANT:")) {
    const productName = message.split(":")[1];
    return `Invalid variant selected for ${productName}.`;
  }

  if (message.startsWith("VARIANT_NOT_ALLOWED:")) {
    const productName = message.split(":")[1];
    return `${productName} does not have selectable variants.`;
  }

  return "Failed to place your order. Please try again.";
}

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

    const order = await createOrderFromCart(
      user.id,
      validation.data.shippingAddress,
    );

    revalidatePath("/cart");
    revalidatePath("/orders");
    revalidatePath("/admin/orders");
    revalidatePath("/admin");

    return {
      success: true,
      message: "Order placed successfully.",
      orderId: String((order as { _id: unknown })._id),
    };
  } catch (error: unknown) {
    console.error("Create order action error:", error);

    return {
      success: false,
      message: getCheckoutErrorMessage(error),
    };
  }
}
