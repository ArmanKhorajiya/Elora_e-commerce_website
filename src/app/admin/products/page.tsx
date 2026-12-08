"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { Product } from "@/types/product";

import {
  createProductAction,
  updateProductAction,
  deactivateProductAction,
} from "@/actions/product.actions";

const productFormSchema = z.object({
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

type ProductForm = z.infer<typeof productFormSchema>;

const emptyForm: ProductForm = {
  name: "",
  slug: "",
  description: "",
  price: "",
  compareAtPrice: "",
  images: [""],
  category: "",
  subCategory: "",
  brand: "",
  variants: "",
  sku: "",
  stock: "0",
  tags: "",
};

type AdminProductsPageProps = {
  initialMode?: "new" | "edit";
  productId?: string;
};

export default function AdminProductsPage({
  initialMode,
  productId,
}: AdminProductsPageProps) {
  const router = useRouter();
  const initialRouteHandled = useRef<string | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formError, setFormError] = useState("");

  const [imageUrls, setImageUrls] = useState<string[]>([""]);

  const {
    register,
    handleSubmit: submitForm,
    reset,
    setValue,
    formState: { errors: formErrors },
  } = useForm<ProductForm>({
    resolver: zodResolver(productFormSchema),
    defaultValues: emptyForm,
  });

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "50",
      });

      if (search) {
        params.set("search", search);
      }

      const response = await fetch(`/api/products?${params.toString()}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load products");
      }

      setProducts(data.products || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalProducts(data.pagination?.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Open the form whenever the user enters a new Add/Edit route.
  useEffect(() => {
    if (!initialMode) {
      initialRouteHandled.current = null;
      return;
    }

    if (loading) return;

    const routeKey = `${initialMode}:${productId ?? ""}`;

    if (initialRouteHandled.current === routeKey) return;

    initialRouteHandled.current = routeKey;

    if (initialMode === "new") {
      setEditingProduct(null);
      setImageUrls([""]);
      reset(emptyForm);
      setFormError("");
      setShowForm(true);
      setMessage("");
      return;
    }

    const product = products.find((item) => item._id === productId);

    if (!product) {
      setError("The requested product could not be found.");
      return;
    }

    const existingImages =
      product.images && product.images.length > 0 ? product.images : [""];

    setEditingProduct(product);
    setImageUrls(existingImages);

    reset({
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: String(product.price),
      compareAtPrice:
        product.compareAtPrice === undefined
          ? ""
          : String(product.compareAtPrice),
      images: existingImages,
      category: product.category,
      subCategory: product.subCategory || "",
      brand: product.brand || "",
      variants: (product.variants || []).join(", "),
      sku: product.sku,
      stock: String(product.stock),
      tags: (product.tags || []).join(", "),
    });

    setFormError("");
    setShowForm(true);
    setMessage("");
  }, [initialMode, productId, loading, products, reset]);
  useEffect(() => {
    if (!initialMode || loading || initialRouteHandled.current) return;

    const routeKey = `${initialMode}:${productId ?? ""}`;
    initialRouteHandled.current = routeKey;

    if (initialMode === "new") {
      setEditingProduct(null);
      setImageUrls([""]);
      reset(emptyForm);
      setFormError("");
      setShowForm(true);
      setMessage("");
      return;
    }

    const product = products.find((item) => item._id === productId);

    if (!product) {
      setError("The requested product could not be found.");
      return;
    }

    const existingImages =
      product.images && product.images.length > 0 ? product.images : [""];

    setEditingProduct(product);
    setImageUrls(existingImages);

    reset({
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: String(product.price),
      compareAtPrice:
        product.compareAtPrice === undefined
          ? ""
          : String(product.compareAtPrice),
      images: existingImages,
      category: product.category,
      subCategory: product.subCategory || "",
      brand: product.brand || "",
      variants: (product.variants || []).join(", "),
      sku: product.sku,
      stock: String(product.stock),
      tags: (product.tags || []).join(", "),
    });

    setFormError("");
    setShowForm(true);
    setMessage("");
  }, [initialMode, productId, loading, products, reset]);

  function generateSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function updateImageUrls(nextUrls: string[]) {
    setImageUrls(nextUrls);

    setValue("images", nextUrls, {
      shouldValidate: true,
      shouldDirty: true,
    });
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingProduct(null);
    setImageUrls([""]);
    reset(emptyForm);
    setFormError("");
    router.replace("/admin/products");
  }

  async function onSubmit(values: ProductForm) {
    try {
      setSaving(true);
      setFormError("");
      setError("");
      setMessage("");

      const images = values.images.map((image) => image.trim()).filter(Boolean);

      const tags = values.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

      const variants = values.variants
        .split(",")
        .map((variant) => variant.trim())
        .filter(Boolean);

      const payload: Record<string, unknown> = {
        name: values.name.trim(),
        slug: values.slug.trim(),
        description: values.description.trim(),
        price: Number(values.price),
        images,
        category: values.category.trim(),
        subCategory: values.subCategory.trim(),
        variants,
        sku: values.sku.trim(),
        stock: Number(values.stock),
        tags,
      };

      if (values.compareAtPrice.trim() !== "") {
        payload.compareAtPrice = Number(values.compareAtPrice);
      }

      if (values.brand.trim() !== "") {
        payload.brand = values.brand.trim();
      }

      if (!editingProduct) {
        payload.isActive = true;
      }

      const result = editingProduct
        ? await updateProductAction(editingProduct._id, payload)
        : await createProductAction(payload);

      if (!result.success) {
        const validationErrors = result.fieldErrors
          ? Object.entries(result.fieldErrors)
              .flatMap(([field, messages]) =>
                messages.map((item) => `${field}: ${item}`),
              )
              .join(", ")
          : "";

        throw new Error(validationErrors || result.message);
      }

      setShowForm(false);
      setEditingProduct(null);
      setImageUrls([""]);
      reset(emptyForm);

      setMessage(result.message);

      await fetchProducts();
      router.replace("/admin/products");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${product.name}"?`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(product._id);
      setError("");
      setMessage("");

      const result = await deactivateProductAction(product._id);

      if (!result.success) {
        throw new Error(result.message);
      }

      setMessage(result.message);
      await fetchProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setDeletingId(null);
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  }

  const inputClass =
    "w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-indigo-500";

  const labelClass = "mb-1.5 block text-sm font-medium text-gray-300";

  const errorClass = "mt-1 text-xs text-red-400";

  return (
    <main className="min-h-screen bg-black px-4 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold">Admin Products</h1>
            <p className="mt-2 text-gray-400">
              Add, edit and manage your store products.
            </p>
          </div>

          <Link
            href="/admin/products/new"
            className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            + Add Product
          </Link>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-800 bg-red-950/40 p-4 text-red-300">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-6 rounded-lg border border-green-800 bg-green-950/40 p-4 text-green-300">
            {message}
          </div>
        )}

        <section className="mb-6 rounded-xl border border-gray-800 bg-gray-900 p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm text-gray-400">Active Products</p>
              <p className="mt-1 text-3xl font-bold">{totalProducts}</p>
            </div>

            <form
              onSubmit={handleSearch}
              className="flex w-full gap-2 sm:max-w-md"
            >
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search product name..."
                className="min-w-0 flex-1 rounded-lg border border-gray-700 bg-gray-950 px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
              />

              <button
                type="submit"
                className="rounded-lg bg-gray-700 px-4 py-2.5 text-sm font-medium transition hover:bg-gray-600"
              >
                Search
              </button>
            </form>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
          <div className="flex items-center justify-between border-b border-gray-800 p-5">
            <div>
              <h2 className="text-lg font-semibold">All Products</h2>
              <p className="mt-1 text-sm text-gray-400">
                Manage your product inventory.
              </p>
            </div>

            <button
              onClick={fetchProducts}
              disabled={loading}
              className="rounded-lg border border-gray-700 px-3 py-2 text-sm transition hover:bg-gray-800 disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <div className="p-12 text-center text-gray-400">
              Loading products...
            </div>
          ) : products.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-lg font-semibold">No products found</p>
              <p className="mt-2 text-sm text-gray-400">
                Add a product or try another search.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-212.5 text-left text-sm">
                <thead className="bg-gray-950 text-xs uppercase tracking-wide text-gray-400">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Product</th>
                    <th className="px-5 py-4 font-semibold">Category</th>
                    <th className="px-5 py-4 font-semibold">Price</th>
                    <th className="px-5 py-4 font-semibold">Stock</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-800">
                  {products.map((product) => (
                    <tr
                      key={product._id}
                      className="transition hover:bg-gray-800/50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {product.images?.[0] ? (
                            <img
                              src={product.images[0]}
                              alt={product.name}
                              className="h-12 w-12 rounded-lg border border-gray-700 object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-800">
                              📦
                            </div>
                          )}

                          <div className="max-w-xs">
                            <p className="font-medium text-white">
                              {product.name}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              SKU: {product.sku}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        <p>{product.category}</p>
                        {product.subCategory && (
                          <p className="mt-1 text-xs text-gray-500">
                            {product.subCategory}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-medium">
                        {formatCurrency(product.price)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={
                            product.stock === 0
                              ? "text-red-400"
                              : product.stock <= 5
                                ? "text-amber-400"
                                : "text-gray-300"
                          }
                        >
                          {product.stock}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full bg-green-950 px-3 py-1 text-xs font-semibold text-green-400">
                          Active
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <Link
                            href={`/admin/products/${product._id}/edit`}
                            className="rounded-lg border border-gray-700 px-3 py-2 text-xs font-medium transition hover:bg-gray-700"
                          >
                            Edit
                          </Link>

                          <button
                            onClick={() => deleteProduct(product)}
                            disabled={deletingId === product._id}
                            className="rounded-lg border border-red-900 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-950 disabled:opacity-50"
                          >
                            {deletingId === product._id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-gray-800 px-5 py-4">
              <p className="text-sm text-gray-400">
                Page {page} of {totalPages}
              </p>

              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-lg border border-gray-700 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-gray-700 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4">
            <div className="my-8 w-full max-w-2xl rounded-2xl border border-gray-700 bg-gray-900 shadow-2xl">
              <div className="flex items-center justify-between border-b border-gray-800 p-5">
                <div>
                  <h2 className="text-xl font-bold">
                    {editingProduct ? "Edit Product" : "Add New Product"}
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    Enter the product information below.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-lg px-3 py-2 text-xl text-gray-400 hover:bg-gray-800 hover:text-white disabled:opacity-50"
                  aria-label="Close form"
                >
                  ×
                </button>
              </div>

              <form onSubmit={submitForm(onSubmit)} className="space-y-5 p-5">
                {formError && (
                  <div className="rounded-lg border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">
                    {formError}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Product Name *</label>
                    <input
                      {...register("name", {
                        onChange: (event) => {
                          if (!editingProduct) {
                            setValue("slug", generateSlug(event.target.value), {
                              shouldValidate: true,
                            });
                          }
                        },
                      })}
                      className={inputClass}
                      placeholder="Product name"
                    />
                    {formErrors.name && (
                      <p className={errorClass}>{formErrors.name.message}</p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>Slug *</label>
                    <input
                      {...register("slug")}
                      className={inputClass}
                      placeholder="product-name"
                    />
                    {formErrors.slug && (
                      <p className={errorClass}>{formErrors.slug.message}</p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>Price (₹) *</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      {...register("price")}
                      className={inputClass}
                      placeholder="999"
                    />
                    {formErrors.price && (
                      <p className={errorClass}>{formErrors.price.message}</p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>Compare At Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      {...register("compareAtPrice")}
                      className={inputClass}
                      placeholder="Optional"
                    />
                    {formErrors.compareAtPrice && (
                      <p className={errorClass}>
                        {formErrors.compareAtPrice.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>Category *</label>
                    <input
                      {...register("category")}
                      className={inputClass}
                      placeholder="Electronics"
                    />
                    {formErrors.category && (
                      <p className={errorClass}>
                        {formErrors.category.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>Subcategory</label>
                    <input
                      {...register("subCategory")}
                      className={inputClass}
                      placeholder="Mobiles"
                    />
                    {formErrors.subCategory && (
                      <p className={errorClass}>
                        {formErrors.subCategory.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>Brand</label>
                    <input
                      {...register("brand")}
                      className={inputClass}
                      placeholder="Brand name"
                    />
                    {formErrors.brand && (
                      <p className={errorClass}>{formErrors.brand.message}</p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>SKU *</label>
                    <input
                      {...register("sku", {
                        onChange: (event) =>
                          setValue("sku", event.target.value.toUpperCase()),
                      })}
                      className={inputClass}
                      placeholder="PROD-001"
                    />
                    {formErrors.sku && (
                      <p className={errorClass}>{formErrors.sku.message}</p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>Stock *</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      {...register("stock")}
                      className={inputClass}
                      placeholder="10"
                    />
                    {formErrors.stock && (
                      <p className={errorClass}>{formErrors.stock.message}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Description *</label>
                  <textarea
                    rows={4}
                    {...register("description")}
                    className={inputClass}
                    placeholder="Describe your product..."
                  />
                  {formErrors.description && (
                    <p className={errorClass}>
                      {formErrors.description.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Product Image URLs *</label>

                  <div className="space-y-3">
                    {imageUrls.map((imageUrl, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="url"
                          value={imageUrl}
                          onChange={(event) => {
                            const nextUrls = [...imageUrls];
                            nextUrls[index] = event.target.value;
                            updateImageUrls(nextUrls);
                          }}
                          className={inputClass}
                          placeholder={`Image URL ${index + 1}`}
                        />

                        {imageUrls.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextUrls = imageUrls.filter(
                                (_, imageIndex) => imageIndex !== index,
                              );
                              updateImageUrls(nextUrls);
                            }}
                            className="shrink-0 rounded-lg border border-red-900 px-3 py-2.5 text-sm text-red-400 transition hover:bg-red-950"
                            aria-label={`Remove image ${index + 1}`}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => updateImageUrls([...imageUrls, ""])}
                    className="mt-3 rounded-lg border border-indigo-500 px-4 py-2 text-sm font-medium text-indigo-400 transition hover:bg-indigo-950"
                  >
                    + Add More Image
                  </button>

                  {formErrors.images && (
                    <p className={errorClass}>{formErrors.images.message}</p>
                  )}

                  <p className="mt-1 text-xs text-gray-500">
                    Add one or more valid image URLs. You can add or remove
                    image fields.
                  </p>
                </div>

                <div>
                  <label className={labelClass}>Variants</label>
                  <input
                    {...register("variants")}
                    className={inputClass}
                    placeholder="Small, Medium, Large"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Optional. Separate product variants with commas.
                  </p>
                </div>

                <div>
                  <label className={labelClass}>Tags</label>
                  <input
                    {...register("tags")}
                    className={inputClass}
                    placeholder="mobile, electronics, smartphone"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Separate tags with commas.
                  </p>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-gray-800 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={saving}
                    className="rounded-lg border border-gray-700 px-5 py-2.5 text-sm font-medium transition hover:bg-gray-800 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving
                      ? "Saving..."
                      : editingProduct
                        ? "Save Changes"
                        : "Create Product"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
