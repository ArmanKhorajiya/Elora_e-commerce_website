"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface OrderItem {
  product: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

interface Order {
  _id: string;
  items: OrderItem[];
  totalAmount: number;
  status: "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
  createdAt: string;
}

interface OrdersResponse {
  orders: Order[];
  pagination: {
    page: number;
    limit: number;
    totalOrders: number;
    totalPages: number;
  };
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchOrders() {
      try {
        const response = await fetch("/api/orders");

        if (response.status === 401) {
          setError("Please login to view your orders.");
          return;
        }

        const data: OrdersResponse = await response.json();

        if (!response.ok) {
          throw new Error("Failed to fetch orders");
        }

        setOrders(data.orders);
      } catch {
        setError("Unable to load your orders.");
      } finally {
        setLoading(false);
      }
    }

    fetchOrders();
  }, []);

  function getStatusStyle(status: Order["status"]) {
    switch (status) {
      case "delivered":
        return "bg-green-500/10 text-green-400";

      case "cancelled":
        return "bg-red-500/10 text-red-400";

      case "shipped":
        return "bg-blue-500/10 text-blue-400";

      case "confirmed":
        return "bg-purple-500/10 text-purple-400";

      default:
        return "bg-yellow-500/10 text-yellow-400";
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-zinc-950 p-8 text-white">
        <p className="text-center text-zinc-400">Loading your orders...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-zinc-950 p-8 text-white">
        <div className="mx-auto max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">
          <h1 className="text-2xl font-bold">Orders</h1>

          <p className="mt-3 text-zinc-400">{error}</p>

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

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">My Orders</h1>

          <p className="mt-2 text-zinc-400">
            View your order history and status.
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-10 text-center">
            <h2 className="text-xl font-semibold">No orders yet</h2>

            <p className="mt-3 text-zinc-400">
              Your placed orders will appear here.
            </p>

            <Link
              href="/products"
              className="mt-6 inline-block rounded-lg bg-white px-6 py-3 font-semibold text-black"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <article
                key={order._id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 pb-5">
                  <div>
                    <p className="text-sm text-zinc-400">Order ID</p>

                    <p className="mt-1 break-all font-medium">{order._id}</p>

                    <p className="mt-2 text-sm text-zinc-500">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-sm capitalize ${getStatusStyle(
                      order.status,
                    )}`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="space-y-4 py-5">
                  {order.items.map((item, index) => (
                    <div
                      key={`${item.product}-${index}`}
                      className="flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="font-medium">{item.name}</p>

                        <p className="mt-1 text-sm text-zinc-400">
                          ₹{item.price.toFixed(2)} × {item.quantity}
                        </p>
                      </div>

                      <p className="whitespace-nowrap font-medium">
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between border-t border-zinc-800 pt-5 text-lg font-semibold">
                  <span>Order Total</span>

                  <span>₹{order.totalAmount.toFixed(2)}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
