import { z } from "zod";

export const createReviewSchema = z.object({
  orderId: z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid order ID"),
  productId: z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid product ID"),
  rating: z
    .number()
    .int("Rating must be a whole number")
    .min(1, "Rating must be at least 1")
    .max(5, "Rating cannot exceed 5"),
  comment: z
    .string()
    .trim()
    .min(3, "Review must contain at least 3 characters")
    .max(1000, "Review cannot exceed 1000 characters"),
});

export const updateReviewSchema = z.object({
  rating: z
    .number()
    .int("Rating must be a whole number")
    .min(1, "Rating must be at least 1")
    .max(5, "Rating cannot exceed 5"),
  comment: z
    .string()
    .trim()
    .min(3, "Review must contain at least 3 characters")
    .max(1000, "Review cannot exceed 1000 characters"),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;
