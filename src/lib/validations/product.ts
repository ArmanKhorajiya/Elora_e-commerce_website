import { z } from "zod";

// Shared schema for the Add/Edit Product form.
// Form inputs are strings because HTML inputs return string values.
export const productFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),

  slug: z
    .string()
    .trim()
    .min(2, "Slug is required")
    .max(100)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and hyphens",
    ),

  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(2000, "Description cannot exceed 2000 characters"),

  price: z
    .string()
    .refine(
      (value) =>
        value.trim() !== "" &&
        Number.isFinite(Number(value)) &&
        Number(value) >= 0,
      "Enter a valid price",
    ),

  compareAtPrice: z
    .string()
    .refine(
      (value) =>
        value.trim() === "" ||
        (Number.isFinite(Number(value)) && Number(value) >= 0),
      "Enter a valid compare price",
    ),

  images: z.array(z.string()).refine((values) => {
    const urls = values.map((url) => url.trim()).filter(Boolean);

    return (
      urls.length > 0 &&
      urls.every((url) => z.string().url().safeParse(url).success)
    );
  }, "Enter at least one valid image URL"),

  category: z.string().trim().min(1, "Category is required"),
  subCategory: z.string(),
  brand: z.string(),
  variants: z.string(),

  sku: z
    .string()
    .trim()
    .min(1, "SKU is required")
    .max(50, "SKU cannot exceed 50 characters"),

  stock: z
    .string()
    .refine(
      (value) =>
        value.trim() !== "" &&
        Number.isInteger(Number(value)) &&
        Number(value) >= 0,
      "Stock must be a non-negative whole number",
    ),

  tags: z.string(),
});

export type ProductForm = z.infer<typeof productFormSchema>;

// Server-side schema for creating a product.
export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(100),

  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: "Slug must contain lowercase letters, numbers, and hyphens",
    }),

  description: z.string().trim().min(1).max(2000),

  price: z.number().finite().min(0),

  compareAtPrice: z.number().finite().min(0).optional(),

  images: z.array(z.string().url()).min(1),

  category: z.string().trim().min(1),

  subCategory: z.string().trim().optional(),

  brand: z.string().trim().optional(),

  variants: z.array(z.string().trim().min(1)).optional().default([]),

  sku: z.string().trim().min(1).max(50),

  stock: z.number().int().min(0),

  tags: z.array(z.string().trim()).optional(),

  isActive: z.boolean().optional(),
});

export const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update",
  });

export type CreateProductInput = z.infer<typeof createProductSchema>;

export type UpdateProductInput = z.infer<typeof updateProductSchema>;
