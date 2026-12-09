"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/get-user";
import {
  createOrderFromCart,
  updateAdminOrderStatus,
} from "@/lib/services/order.service";
import { ORDER_STATUSES, STATUSES_REQUIRING_REASON } from "@/lib/order-status";
import type { OrderStatus } from "@/models/Order";
import { createCheckoutOrderSchema } from "@/lib/validations/order";

export type CreateOrderActionResult = {
  success: boolean;
  message: string;
  orderId?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type UpdateAdminOrderStatusResult = {
  success: boolean;
  message: string;
};

export type UpdateAdminOrderStatusInput = {
  orderId: string;
  status: OrderStatus;
  reason?: string;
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

function getAdminOrderErrorMessage(error: unknown): string {
  const message =
    error instanceof Error ? error.message : "Failed to update order status.";

  if (message === "ORDER_NOT_FOUND") {
    return "Order not found.";
  }

  if (message === "ORDER_STATUS_CONFLICT") {
    return "This order was updated by another request. Refresh and try again.";
  }

  if (message.startsWith("INVALID_TRANSITION:")) {
    const [, currentStatus, nextStatus] = message.split(":");

    return `Cannot change order status from ${currentStatus} to ${nextStatus}.`;
  }

  return "Failed to update order status. Please try again.";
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
      const fieldErrors: Record<string, string[]> = {};

      for (const issue of validation.error.issues) {
        const field = issue.path.join(".");

        if (!field) continue;

        if (!fieldErrors[field]) {
          fieldErrors[field] = [];
        }

        fieldErrors[field].push(issue.message);
      }

      return {
        success: false,
        message: "Please correct the highlighted fields.",
        fieldErrors,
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

export async function updateAdminOrderStatusAction(
  input: UpdateAdminOrderStatusInput,
): Promise<UpdateAdminOrderStatusResult> {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return {
        success: false,
        message: "Please login to continue.",
      };
    }

    if (user.role !== "admin") {
      return {
        success: false,
        message: "Admin access required.",
      };
    }

    if (
      typeof input.orderId !== "string" ||
      !mongoose.isValidObjectId(input.orderId)
    ) {
      return {
        success: false,
        message: "Invalid order ID.",
      };
    }

    if (
      typeof input.status !== "string" ||
      !ORDER_STATUSES.includes(input.status)
    ) {
      return {
        success: false,
        message: "Invalid order status.",
      };
    }

    const reason = typeof input.reason === "string" ? input.reason.trim() : "";

    const adminReasonRequired =
      STATUSES_REQUIRING_REASON.includes(input.status) &&
      input.status !== "cancelled" &&
      input.status !== "rejected";

    if (adminReasonRequired) {
      if (reason.length < 3 || reason.length > 500) {
        return {
          success: false,
          message: "Please provide a reason between 3 and 500 characters.",
        };
      }
    } else if (reason.length > 500) {
      return {
        success: false,
        message: "Reason cannot exceed 500 characters.",
      };
    }

    await updateAdminOrderStatus(input.orderId, user.id, input.status, reason);

    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${input.orderId}`);
    revalidatePath("/admin");
    revalidatePath("/admin/analytics");

    return {
      success: true,
      message: "Order status updated successfully.",
    };
  } catch (error: unknown) {
    console.error("Admin order status action error:", error);

    return {
      success: false,
      message: getAdminOrderErrorMessage(error),
    };
  }
}
