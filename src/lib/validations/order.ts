import { z } from "zod";

export const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  phone: z.string().trim().min(10, "Enter a valid phone number").max(15),
  address: z.string().trim().min(5, "Address is required").max(200),
  city: z.string().trim().min(2, "City is required").max(100),
  state: z.string().trim().min(2, "State is required").max(100),
  postalCode: z.string().trim().min(4, "Postal code is required").max(10),
  country: z.string().trim().min(2, "Country is required").max(100),
});

// Existing API route schema. Keeps compatibility with /api/orders.
export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid product ID"),
        variant: z
          .string()
          .trim()
          .max(100, "Variant is too long")
          .optional()
          .default(""),
        quantity: z
          .number()
          .int()
          .min(1, "Quantity must be at least 1")
          .max(100, "Quantity cannot exceed 100"),
      }),
    )
    .min(1, "Order must contain at least one product"),

  shippingAddress: shippingAddressSchema,
});

// New checkout action schema. Cart items come from MongoDB.
export const createCheckoutOrderSchema = z.object({
  shippingAddress: shippingAddressSchema,
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
