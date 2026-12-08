"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/get-user";
import {
  createOrderReview,
  updateUserReview,
  deleteUserReview,
} from "@/lib/services/review.service";
import {
  createReviewSchema,
  updateReviewSchema,
} from "@/lib/validations/review";

export type ReviewActionResult = {
  success: boolean;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

function revalidateReviewPages() {
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/products/[id]", "page");
  revalidatePath("/orders");
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    switch (error.message) {
      case "ORDER_NOT_FOUND":
        return "Order not found or you do not have permission to access it.";
      case "ORDER_NOT_DELIVERED":
        return "You can review products only after delivery.";
      case "PRODUCT_NOT_IN_ORDER":
        return "This product does not belong to the selected order.";
      case "REVIEW_ALREADY_EXISTS":
        return "You have already reviewed this product.";
      case "REVIEW_NOT_FOUND":
        return "Review not found or you do not have permission to modify it.";
    }
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    return "You have already reviewed this product.";
  }

  return "Something went wrong. Please try again.";
}

export async function createReviewAction(
  input: unknown,
): Promise<ReviewActionResult> {
  const user = await getCurrentUser();

  if (!user) {
    return {
      success: false,
      message: "Please log in to submit a review.",
    };
  }

  const validation = createReviewSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      message: "Please correct the review details.",
      fieldErrors: validation.error.flatten().fieldErrors,
    };
  }

  try {
    const { orderId, productId, rating, comment } = validation.data;

    await createOrderReview({
      orderId,
      userId: user.id,
      productId,
      rating,
      comment,
    });

    revalidateReviewPages();
    revalidatePath(`/orders/${orderId}`);
    revalidatePath(`/products/${productId}`);

    return {
      success: true,
      message: "Your review was submitted successfully.",
    };
  } catch (error: unknown) {
    console.error("Create review action error:", error);

    return {
      success: false,
      message: getErrorMessage(error),
    };
  }
}

export async function updateReviewAction(
  reviewId: string,
  input: unknown,
): Promise<ReviewActionResult> {
  const user = await getCurrentUser();

  if (!user) {
    return {
      success: false,
      message: "Please log in to update your review.",
    };
  }

  if (!mongoose.isValidObjectId(reviewId)) {
    return {
      success: false,
      message: "Invalid review ID.",
    };
  }

  const validation = updateReviewSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      message: "Please correct the review details.",
      fieldErrors: validation.error.flatten().fieldErrors,
    };
  }

  try {
    const review = await updateUserReview({
      reviewId,
      userId: user.id,
      rating: validation.data.rating,
      comment: validation.data.comment,
    });

    revalidateReviewPages();

    const productId = String((review as { product: unknown }).product);

    revalidatePath(`/products/${productId}`);

    return {
      success: true,
      message: "Your review was updated successfully.",
    };
  } catch (error: unknown) {
    console.error("Update review action error:", error);

    return {
      success: false,
      message: getErrorMessage(error),
    };
  }
}

export async function deleteReviewAction(
  reviewId: string,
): Promise<ReviewActionResult> {
  const user = await getCurrentUser();

  if (!user) {
    return {
      success: false,
      message: "Please log in to delete your review.",
    };
  }

  if (!mongoose.isValidObjectId(reviewId)) {
    return {
      success: false,
      message: "Invalid review ID.",
    };
  }

  try {
    const productId = await deleteUserReview(reviewId, user.id);

    revalidateReviewPages();
    revalidatePath(`/products/${productId}`);

    return {
      success: true,
      message: "Your review was deleted successfully.",
    };
  } catch (error: unknown) {
    console.error("Delete review action error:", error);

    return {
      success: false,
      message: getErrorMessage(error),
    };
  }
}
