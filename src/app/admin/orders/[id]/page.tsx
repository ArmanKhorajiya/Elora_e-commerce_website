import Link from "next/link";
import mongoose from "mongoose";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import connectDB from "@/lib/mongodb";
import Order, { type OrderStatus } from "@/models/Order";
import OrderStatusActions from "./OrderStatusActions";
import { formatISTDateTime } from "@/lib/date-time";
import Image from "next/image";

export const instant = false;

type AdminOrder = {
  _id: mongoose.Types.ObjectId;
  orderNumber: string;
  user: {
    _id: mongoose.Types.ObjectId;
    name: string;
    email: string;
  } | null;
  items: {
    product: mongoose.Types.ObjectId;
    name: string;
    variant?: string;
    price: number;
    quantity: number;
    image?: string;
  }[];
  shippingAddress: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  subtotal: number;
  shippingFee: number;
  total: number;
  totalAmount: number;
  paymentMethod: string;
  status: OrderStatus;
  statusHistory: {
    status: OrderStatus;
    role: "user" | "admin";
    note?: string;
    changedAt: Date;
  }[];
  createdAt: Date;
  deliveredAt?: Date;
};

type PageProps = {
  params: Promise<{ id: string }>;
};

const statusLabels: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rejected: "Rejected",
  return_requested: "Return Requested",
  returned: "Returned",
  return_rejected: "Return Rejected",
};

function getStatusStyle(status: OrderStatus) {
  switch (status) {
    case "delivered":
    case "returned":
      return "bg-green-500/10 text-green-400";
    case "cancelled":
    case "rejected":
    case "return_rejected":
      return "bg-red-500/10 text-red-400";
    case "shipped":
      return "bg-blue-500/10 text-blue-400";
    case "confirmed":
      return "bg-purple-500/10 text-purple-400";
    case "return_requested":
      return "bg-orange-500/10 text-orange-400";
    default:
      return "bg-yellow-500/10 text-yellow-400";
  }
}

function formatPrice(amount: number) {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default async function AdminOrderDetailsPage({ params }: PageProps) {
  const { id } = await params;

  if (!mongoose.isValidObjectId(id)) {
    notFound();
  }

  await connection();
  await connectDB();

  const order = (await Order.findById(id)
    .populate("user", "name email")
    .lean()) as unknown as AdminOrder | null;

  if (!order) {
    notFound();
  }

  const subtotal =
    order.subtotal ??
    order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const total = order.total ?? order.totalAmount;
  const shippingFee = order.shippingFee ?? Math.max(0, total - subtotal);

  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <main className="min-h-screen bg-black px-4 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/admin/orders"
          className="mb-6 inline-flex text-sm text-indigo-400 transition hover:text-indigo-300"
        >
          ← Back to Admin Orders
        </Link>

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Order Details</h1>
            <p className="mt-2 text-sm text-gray-400">
              Order Number:{" "}
              <span className="font-semibold text-white">
                {order.orderNumber || order._id.toString()}
              </span>
            </p>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-sm font-semibold ${getStatusStyle(
              order.status,
            )}`}
          >
            {statusLabels[order.status]}
          </span>
        </div>

        <OrderStatusActions
          orderId={order._id.toString()}
          currentStatus={order.status}
        />

        <section className="mb-6 rounded-xl border border-gray-800 bg-gray-900 p-5">
          <h2 className="mb-5 text-lg font-semibold">Customer Information</h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-sm text-gray-400">Customer Name</p>
              <p className="mt-1 font-medium">
                {order.user?.name || "Customer"}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-400">Email Address</p>
              <p className="mt-1 break-all font-medium">
                {order.user?.email || "Not available"}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-400">Order Date</p>
              <p className="mt-1 font-medium">
                {formatISTDateTime(order.createdAt)}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-400">Payment Method</p>
              <p className="mt-1 font-medium">
                {order.paymentMethod === "COD"
                  ? "Cash on Delivery (COD)"
                  : order.paymentMethod}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-400">Total Items</p>
              <p className="mt-1 font-medium">{itemCount}</p>
            </div>

            <div>
              <p className="text-sm text-gray-400">Order ID</p>
              <p className="mt-1 break-all font-mono text-xs text-gray-300">
                {order._id.toString()}
              </p>
            </div>
          </div>
        </section>

        <section className="mb-6 rounded-xl border border-gray-800 bg-gray-900 p-5">
          <h2 className="mb-5 text-lg font-semibold">Shipping Address</h2>

          <div className="space-y-1 text-sm text-gray-300">
            <p className="font-semibold text-white">
              {order.shippingAddress.fullName}
            </p>
            <p>Phone: {order.shippingAddress.phone}</p>
            <p>{order.shippingAddress.address}</p>
            <p>
              {[
                order.shippingAddress.city,
                order.shippingAddress.state,
                order.shippingAddress.postalCode,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p>{order.shippingAddress.country}</p>
          </div>
        </section>

        <section className="mb-6 rounded-xl border border-gray-800 bg-gray-900 p-5">
          <h2 className="mb-5 text-lg font-semibold">Ordered Products</h2>

          <div className="space-y-5">
            {order.items.map((item, index) => (
              <div
                key={`${item.product.toString()}-${index}`}
                className="flex flex-wrap items-center gap-4 border-b border-gray-800 pb-5 last:border-0 last:pb-0"
              >
                <Link
                  href={`/products/${item.product.toString()}`}
                  className="shrink-0"
                  title={`View ${item.name}`}
                >
                  {item.image ? (
                    <Image
                      src={item.image}
                      alt={item.name}
                      width={80}
                      height={80}
                      unoptimized
                      className="h-20 w-20 rounded-lg border border-gray-700 bg-white object-contain transition hover:opacity-80"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-gray-700 bg-gray-800 text-xs text-gray-500">
                      No Image
                    </div>
                  )}
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${item.product.toString()}`}
                    className="font-medium transition hover:text-indigo-400"
                  >
                    {item.name}
                  </Link>

                  {item.variant && (
                    <p className="mt-1 text-sm text-indigo-300">
                      Variant: {item.variant}
                    </p>
                  )}

                  <p className="mt-1 text-sm text-gray-400">
                    {formatPrice(item.price)} × {item.quantity}
                  </p>
                </div>

                <p className="font-semibold">
                  {formatPrice(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-3 border-t border-gray-800 pt-5 text-sm">
            <div className="flex justify-between text-gray-400">
              <span>Subtotal</span>
              <span className="text-white">{formatPrice(subtotal)}</span>
            </div>

            <div className="flex justify-between text-gray-400">
              <span>Shipping Fee</span>
              <span className="text-green-400">
                {shippingFee === 0 ? "Free" : formatPrice(shippingFee)}
              </span>
            </div>

            <div className="flex justify-between border-t border-gray-800 pt-4 text-base font-bold">
              <span>Order Total</span>
              <span>{formatPrice(total)}</span>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-gray-800 bg-gray-900 p-5">
          <h2 className="mb-5 text-lg font-semibold">Order Status Timeline</h2>

          {order.statusHistory?.length ? (
            <div className="space-y-5">
              {order.statusHistory.map((entry, index) => (
                <div key={`${entry.status}-${index}`} className="flex gap-4">
                  <div className="mt-1.5 h-3 w-3 shrink-0 rounded-full bg-indigo-500" />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">
                        {statusLabels[entry.status]}
                      </span>

                      <span className="text-xs text-gray-500">
                        {entry.role === "admin"
                          ? "Updated by Admin"
                          : "Updated by Customer"}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-gray-500">
                      {formatISTDateTime(entry.changedAt)}
                    </p>

                    {entry.note && (
                      <p className="mt-2 text-sm text-gray-400">
                        Reason: {entry.note}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">
              No status history is available for this order.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
