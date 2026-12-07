import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth/get-user";
import Order from "@/models/Order";
export const instant = false;
type SuccessPageProps = {
  params: Promise<{ id: string }>;
};

export default async function OrderSuccessPage({ params }: SuccessPageProps) {
  const { id } = await params;

  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?callbackUrl=/orders/${id}/success`);
  }

  if (!mongoose.isValidObjectId(id)) {
    notFound();
  }

  await connectDB();

  // Only the owner of this order can view its success page.
  const order = await Order.findOne({
    _id: id,
    user: user.id,
  }).lean();

  if (!order) {
    notFound();
  }

  const total = order.total ?? order.totalAmount;

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-12 text-white sm:px-6">
      <div className="mx-auto max-w-2xl">
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 sm:p-8">
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10 text-4xl text-green-400">
              ✓
            </div>

            <h1 className="mt-5 text-2xl font-bold sm:text-3xl">
              Order Placed Successfully!
            </h1>

            <p className="mt-2 text-zinc-400">
              Thank you for your purchase. Your order has been received.
            </p>

            <p className="mt-5 text-sm text-zinc-400">Order Number</p>

            <p className="mt-1 break-all font-semibold text-indigo-400">
              {order.orderNumber}
            </p>

            <span className="mt-4 inline-block rounded-full bg-yellow-500/10 px-4 py-2 text-sm font-semibold text-yellow-400">
              Pending
            </span>
          </div>

          <div className="my-7 border-t border-zinc-800" />

          <section>
            <h2 className="mb-4 text-lg font-semibold">Order Items</h2>

            <div className="space-y-4">
              {order.items.map((item, index) => (
                <div
                  key={`${item.product.toString()}-${index}`}
                  className="flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{item.name}</p>

                    {item.variant && (
                      <p className="mt-1 text-sm text-zinc-400">
                        Variant: {item.variant}
                      </p>
                    )}

                    <p className="mt-1 text-sm text-zinc-400">
                      ₹{item.price.toLocaleString("en-IN")} × {item.quantity}
                    </p>
                  </div>

                  <p className="shrink-0 font-semibold">
                    ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <div className="my-7 border-t border-zinc-800" />

          <section>
            <h2 className="mb-3 text-lg font-semibold">Shipping Address</h2>

            <div className="space-y-1 text-sm text-zinc-300">
              <p className="font-medium text-white">
                {order.shippingAddress.fullName}
              </p>
              <p>Phone: {order.shippingAddress.phone}</p>
              <p>{order.shippingAddress.address}</p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state},{" "}
                {order.shippingAddress.postalCode}
              </p>
              <p>{order.shippingAddress.country}</p>
            </div>
          </section>

          <div className="my-7 border-t border-zinc-800" />

          <section className="space-y-3">
            <div className="flex justify-between text-sm text-zinc-400">
              <span>Subtotal</span>
              <span>₹{order.subtotal.toLocaleString("en-IN")}</span>
            </div>

            <div className="flex justify-between text-sm text-zinc-400">
              <span>Shipping</span>
              <span>
                {order.shippingFee === 0
                  ? "Free"
                  : `₹${order.shippingFee.toLocaleString("en-IN")}`}
              </span>
            </div>

            <div className="flex justify-between border-t border-zinc-800 pt-3 text-lg font-bold">
              <span>Total</span>
              <span>₹{total.toLocaleString("en-IN")}</span>
            </div>

            <p className="text-sm text-zinc-400">
              Payment Method: Cash on Delivery
            </p>
          </section>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Link
              href={`/orders/${order._id.toString()}`}
              className="rounded-lg bg-indigo-600 px-5 py-3 text-center font-semibold text-white transition hover:bg-indigo-500"
            >
              View Order
            </Link>

            <Link
              href="/products"
              className="rounded-lg border border-zinc-700 px-5 py-3 text-center font-semibold text-white transition hover:bg-zinc-800"
            >
              Continue Shopping
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
