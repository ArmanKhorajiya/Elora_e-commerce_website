"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";

import { useCart } from "@/content/CartContext";
import { createOrderAction } from "@/actions/order.actions";
import { createCheckoutOrderSchema } from "@/lib/validations/order";

const checkoutFormSchema = createCheckoutOrderSchema;

type CheckoutFormData = z.infer<typeof checkoutFormSchema>;

const initialAddress = {
  fullName: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
};

const fields = [
  { name: "fullName", label: "Full Name" },
  { name: "phone", label: "Phone Number" },
  { name: "address", label: "Address" },
  { name: "city", label: "City" },
  { name: "state", label: "State" },
  { name: "postalCode", label: "Postal Code" },
  { name: "country", label: "Country" },
] as const;

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);

export default function CheckoutPage() {
  const router = useRouter();
  const { cartItems, clearCart } = useCart();

  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );

  const shippingFee = 0;
  const total = subtotal + shippingFee;

  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      shippingAddress: initialAddress,
    },
  });

  useEffect(() => {
    async function checkAuthentication() {
      try {
        const response = await fetch("/api/auth/me");
        setIsAuthenticated(response.ok);
      } catch {
        setIsAuthenticated(false);
      }
    }

    checkAuthentication();
  }, []);

  async function handlePlaceOrder(data: CheckoutFormData) {
    setError("");

    if (!isAuthenticated) {
      setError("Please login before placing your order.");
      return;
    }

    if (cartItems.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await createOrderAction({
        shippingAddress: data.shippingAddress,
      });

      if (!result.success) {
        let hasFieldErrors = false;

        if (result.fieldErrors) {
          Object.entries(result.fieldErrors).forEach(([field, messages]) => {
            if (messages?.length) {
              setFieldError(field as Path<CheckoutFormData>, {
                type: "server",
                message: messages[0],
              });

              hasFieldErrors = true;
            }
          });
        }

        setError(
          hasFieldErrors
            ? "Please correct the highlighted fields."
            : result.message,
        );

        return;
      }

      if (!result.orderId) {
        throw new Error("Order was created but its ID was not returned.");
      }

      clearCart();
      router.replace(`/orders/${result.orderId}/success`);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isAuthenticated === null) {
    return (
      <main className="min-h-screen bg-zinc-950 p-8 text-white">
        <p className="text-center text-zinc-400">Checking login...</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-zinc-950 p-8 text-white">
        <div className="mx-auto max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">
          <h1 className="text-2xl font-bold">Login Required</h1>
          <p className="mt-3 text-zinc-400">
            Please login to continue with checkout.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-lg bg-white px-6 py-3 font-semibold text-black"
          >
            Login
          </Link>
        </div>
      </main>
    );
  }

  if (cartItems.length === 0) {
    return (
      <main className="min-h-screen bg-zinc-950 p-8 text-white">
        <div className="mx-auto max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">
          <h1 className="text-2xl font-bold">Your Cart is Empty</h1>
          <Link
            href="/products"
            className="mt-6 inline-block rounded-lg bg-white px-6 py-3 font-semibold text-black"
          >
            Browse Products
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-8 text-3xl font-bold">Checkout</h1>

        <div className="grid gap-8 lg:grid-cols-3">
          <form
            onSubmit={handleSubmit(handlePlaceOrder)}
            className="space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 lg:col-span-2"
          >
            <h2 className="text-xl font-semibold">Shipping Address</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map(({ name, label }) => {
                const fieldError = errors.shippingAddress?.[name];
                const errorId = `shipping-${name}-error`;

                return (
                  <div
                    key={name}
                    className={name === "address" ? "sm:col-span-2" : ""}
                  >
                    <label
                      htmlFor={name}
                      className="mb-2 block text-sm text-zinc-300"
                    >
                      {label}
                    </label>

                    <input
                      id={name}
                      type="text"
                      aria-invalid={Boolean(fieldError)}
                      aria-describedby={fieldError ? errorId : undefined}
                      {...register(`shippingAddress.${name}`)}
                      className={`w-full rounded-lg border bg-zinc-950 px-4 py-3 outline-none ${
                        fieldError
                          ? "border-red-500 focus:border-red-500"
                          : "border-zinc-700 focus:border-white"
                      }`}
                    />

                    {fieldError?.message && (
                      <p
                        id={errorId}
                        className="mt-1 text-sm text-red-400"
                        role="alert"
                      >
                        {fieldError.message}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {error && (
              <p
                className="rounded-lg bg-red-950/50 p-3 text-sm text-red-300"
                role="alert"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-white px-6 py-3 font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Placing Order..." : "Place Order"}
            </button>
          </form>

          <aside className="h-fit rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <h2 className="mb-5 text-xl font-semibold">Order Summary</h2>

            <div className="space-y-4">
              {cartItems.map((item) => (
                <div
                  key={`${item.product._id}-${item.variant || ""}`}
                  className="flex justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-medium">{item.product.name}</p>

                    {item.variant && (
                      <p className="mt-1 text-zinc-400">
                        Variant: {item.variant}
                      </p>
                    )}

                    <p className="mt-1 text-zinc-400">
                      Quantity: {item.quantity}
                    </p>
                  </div>

                  <p className="whitespace-nowrap">
                    {formatCurrency(item.product.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="my-5 border-t border-zinc-700" />

            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-4 text-zinc-300">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>

              <div className="flex justify-between gap-4 text-zinc-300">
                <span>Shipping Fee</span>
                <span className="font-medium text-green-400">
                  {shippingFee === 0 ? "Free" : formatCurrency(shippingFee)}
                </span>
              </div>
            </div>

            <div className="my-5 border-t border-zinc-700" />

            <div className="flex justify-between gap-4 text-lg font-bold">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>

            <div className="mt-5 rounded-lg border border-zinc-700 bg-zinc-950 p-4">
              <p className="text-sm font-semibold">Payment Method</p>
              <p className="mt-1 text-sm text-zinc-400">
                Cash on Delivery (COD)
              </p>
            </div>

            <p className="mt-4 text-xs text-zinc-500">
              Final price and stock will be verified by the server before the
              order is created.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
