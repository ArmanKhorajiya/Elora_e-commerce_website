"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Product } from "@/types/product";

type ProductForm = {
  name: string;
  slug: string;
  description: string;
  price: string;
  compareAtPrice: string;
  images: string;
  category: string;
  brand: string;
  sku: string;
  stock: string;
  tags: string;
};

const emptyForm: ProductForm = {
  name: "",
  slug: "",
  description: "",
  price: "",
  compareAtPrice: "",
  images: "",
  category: "",
  brand: "",
  sku: "",
  stock: "0",
  tags: "",
};

export default function AdminProductsPage() {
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
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [formError, setFormError] = useState("");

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

  function openAddForm() {
    setEditingProduct(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
    setMessage("");
  }

  function openEditForm(product: Product) {
    setEditingProduct(product);

    setForm({
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: String(product.price),
      compareAtPrice:
        product.compareAtPrice === undefined
          ? ""
          : String(product.compareAtPrice),
      images: product.images.join("\n"),
      category: product.category,
      brand: product.brand || "",
      sku: product.sku,
      stock: String(product.stock),
      tags: (product.tags || []).join(", "),
    });

    setFormError("");
    setShowForm(true);
    setMessage("");
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingProduct(null);
    setForm(emptyForm);
    setFormError("");
  }

  function updateField(field: keyof ProductForm, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function generateSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setFormError("");
      setError("");
      setMessage("");

      const images = form.images
        .split(/[\n,]+/)
        .map((image) => image.trim())
        .filter(Boolean);

      const tags = form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        images,
        category: form.category.trim(),
        sku: form.sku.trim(),
        stock: Number(form.stock),
        tags,
      };

      if (form.compareAtPrice.trim() !== "") {
        payload.compareAtPrice = Number(form.compareAtPrice);
      }

      if (form.brand.trim() !== "") {
        payload.brand = form.brand.trim();
      }

      if (!editingProduct) {
        payload.isActive = true;
      }

      const url = editingProduct
        ? `/api/products/${editingProduct._id}`
        : "/api/products";

      const response = await fetch(url, {
        method: editingProduct ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        const validationErrors = data.errors
          ? Object.entries(data.errors)
              .flatMap(([field, messages]) =>
                Array.isArray(messages)
                  ? messages.map((item) => `${field}: ${item}`)
                  : [],
              )
              .join(", ")
          : "";

        throw new Error(
          validationErrors || data.message || "Failed to save product",
        );
      }

      setShowForm(false);
      setEditingProduct(null);
      setForm(emptyForm);

      setMessage(
        editingProduct
          ? "Product updated successfully."
          : "Product created successfully.",
      );

      await fetchProducts();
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

      const response = await fetch(`/api/products/${product._id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete product");
      }

      setMessage("Product deactivated successfully.");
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

  return (
    <main className="min-h-screen bg-black px-4 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold">Admin Products</h1>
            <p className="mt-2 text-gray-400">
              Add, edit and manage your store products.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            + Add Product
          </button>
        </div>

        {/* Messages */}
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

        {/* Product Summary and Search */}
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

        {/* Products Table */}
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
                        {product.category}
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
                          <button
                            onClick={() => openEditForm(product)}
                            className="rounded-lg border border-gray-700 px-3 py-2 text-xs font-medium transition hover:bg-gray-700"
                          >
                            Edit
                          </button>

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

          {/* Pagination */}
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

        {/* Add / Edit Product Form */}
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
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-lg px-3 py-2 text-xl text-gray-400 hover:bg-gray-800 hover:text-white disabled:opacity-50"
                  aria-label="Close form"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5 p-5">
                {formError && (
                  <div className="rounded-lg border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">
                    {formError}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Product Name *</label>
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={form.name}
                      onChange={(event) => {
                        const name = event.target.value;
                        setForm((previous) => ({
                          ...previous,
                          name,
                          slug: editingProduct
                            ? previous.slug
                            : generateSlug(name),
                        }));
                      }}
                      className={inputClass}
                      placeholder="Product name"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Slug *</label>
                    <input
                      required
                      value={form.slug}
                      onChange={(event) =>
                        updateField("slug", event.target.value)
                      }
                      className={inputClass}
                      placeholder="product-name"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Price (₹) *</label>
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={(event) =>
                        updateField("price", event.target.value)
                      }
                      className={inputClass}
                      placeholder="999"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Compare At Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.compareAtPrice}
                      onChange={(event) =>
                        updateField("compareAtPrice", event.target.value)
                      }
                      className={inputClass}
                      placeholder="Optional"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Category *</label>
                    <input
                      required
                      value={form.category}
                      onChange={(event) =>
                        updateField("category", event.target.value)
                      }
                      className={inputClass}
                      placeholder="Electronics"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Brand</label>
                    <input
                      value={form.brand}
                      onChange={(event) =>
                        updateField("brand", event.target.value)
                      }
                      className={inputClass}
                      placeholder="Brand name"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>SKU *</label>
                    <input
                      required
                      maxLength={50}
                      value={form.sku}
                      onChange={(event) =>
                        updateField("sku", event.target.value.toUpperCase())
                      }
                      className={inputClass}
                      placeholder="PROD-001"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Stock *</label>
                    <input
                      required
                      type="number"
                      min="0"
                      step="1"
                      value={form.stock}
                      onChange={(event) =>
                        updateField("stock", event.target.value)
                      }
                      className={inputClass}
                      placeholder="10"
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Description *</label>
                  <textarea
                    required
                    maxLength={2000}
                    rows={4}
                    value={form.description}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    className={inputClass}
                    placeholder="Describe your product..."
                  />
                </div>

                <div>
                  <label className={labelClass}>Product Image URLs *</label>
                  <textarea
                    required
                    rows={3}
                    value={form.images}
                    onChange={(event) =>
                      updateField("images", event.target.value)
                    }
                    className={inputClass}
                    placeholder={"Enter image URLs, one per line"}
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Each image must be a valid URL. Enter one URL per line.
                  </p>
                </div>

                <div>
                  <label className={labelClass}>Tags</label>
                  <input
                    value={form.tags}
                    onChange={(event) =>
                      updateField("tags", event.target.value)
                    }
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
