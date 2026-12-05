import { z } from "zod";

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
