"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";

import { useCart } from "@/content/CartContext";
import { createOrderAction } from "@/actions/order.actions";
import { createOrderSchema } from "@/lib/validations/order";

type CheckoutFormData = z.infer<typeof createOrderSchema>;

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

export default function CheckoutPage() {
  const { cartItems, totalPrice, clearCart } = useCart();

  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successOrderId, setSuccessOrderId] = useState("");

  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: {
      items: [],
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
        items: cartItems.map((item) => ({
          productId: item.product._id,
          quantity: item.quantity,
        })),
        shippingAddress: data.shippingAddress,
      });

      if (!result.success) {
        if (result.fieldErrors?.shippingAddress) {
          const addressErrors = result.fieldErrors.shippingAddress;

          if (addressErrors.length > 0) {
            setError(addressErrors.join(", "));
          } else {
            setError(result.message);
          }
        } else {
          setError(result.message);
        }

        return;
      }

      if (!result.orderId) {
        throw new Error("Order was created but its ID was not returned.");
      }

      clearCart();
      setSuccessOrderId(result.orderId);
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

  if (successOrderId) {
    return (
      <main className="min-h-screen bg-zinc-950 p-8 text-white">
        <div className="mx-auto max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">
          <div className="text-5xl">✓</div>

          <h1 className="mt-4 text-2xl font-bold">
            Order Placed Successfully!
          </h1>

          <p className="mt-3 text-zinc-400">Your order has been created.</p>

          <p className="mt-4 break-all text-sm text-zinc-500">
            Order ID: {successOrderId}
          </p>

          <Link
            href="/products"
            className="mt-6 inline-block rounded-lg bg-white px-6 py-3 font-semibold text-black"
          >
            Continue Shopping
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
                const fieldName = `shippingAddress.${name}` as const;
                const fieldError = errors.shippingAddress?.[name];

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
                      {...register(fieldName)}
                      className={`w-full rounded-lg border bg-zinc-950 px-4 py-3 outline-none ${
                        fieldError
                          ? "border-red-500 focus:border-red-500"
                          : "border-zinc-700 focus:border-white"
                      }`}
                    />

                    {fieldError?.message && (
                      <p className="mt-1 text-sm text-red-400">
                        {fieldError.message}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {error && (
              <p className="rounded-lg bg-red-950/50 p-3 text-sm text-red-300">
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
                  key={item.product._id}
                  className="flex justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-medium">{item.product.name}</p>

                    <p className="mt-1 text-zinc-400">
                      Quantity: {item.quantity}
                    </p>
                  </div>

                  <p className="whitespace-nowrap">
                    ₹{(item.product.price * item.quantity).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>

            <div className="my-5 border-t border-zinc-700" />

            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span>₹{totalPrice.toFixed(2)}</span>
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
