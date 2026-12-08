import Link from "next/link";
import { connection } from "next/server";

import AdminRevenueCards from "@/components/admin/AdminRevenueCards";
import { getAdminDashboardStats } from "@/lib/services/stats.service";

const adminSections = [
  {
    title: "Manage Products",
    description: "Add, edit, delete, and manage products in your store.",
    href: "/admin/products",
    action: "View Products",
  },
  {
    title: "Manage Orders",
    description: "View customer orders and update their status.",
    href: "/admin/orders",
    action: "View Orders",
  },
  {
    title: "Analytics",
    description: "Monitor revenue, delivered orders, and items sold.",
    href: "/admin/analytics",
    action: "View Analytics",
  },
];

const orderStatCards = [
  { key: "total", title: "Total Orders", color: "text-white" },
  { key: "pending", title: "Pending Orders", color: "text-yellow-400" },
  { key: "inProgress", title: "In Progress", color: "text-blue-400" },
  { key: "delivered", title: "Delivered Orders", color: "text-green-400" },
  {
    key: "cancelledOrRejected",
    title: "Cancelled / Rejected",
    color: "text-red-400",
  },
  {
    key: "waitingReturns",
    title: "Return Requests",
    color: "text-orange-400",
  },
  {
    key: "returned",
    title: "Returned Orders",
    color: "text-purple-400",
  },
  {
    key: "returnRejected",
    title: "Return Rejected",
    color: "text-gray-400",
  },
] as const;

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}

function formatStatus(status: string) {
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getStatusStyle(status: string) {
  switch (status) {
    case "pending":
      return "bg-yellow-500/10 text-yellow-400";
    case "confirmed":
    case "shipped":
      return "bg-blue-500/10 text-blue-400";
    case "delivered":
      return "bg-green-500/10 text-green-400";
    case "cancelled":
    case "rejected":
      return "bg-red-500/10 text-red-400";
    case "return_requested":
      return "bg-orange-500/10 text-orange-400";
    case "returned":
      return "bg-purple-500/10 text-purple-400";
    case "return_rejected":
      return "bg-gray-500/10 text-gray-400";
    default:
      return "bg-gray-500/10 text-gray-400";
  }
}

export default async function AdminPage() {
  await connection();

  const stats = await getAdminDashboardStats();

  return (
    <main className="min-h-screen bg-black px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10">
          <p className="mb-2 text-sm font-medium text-indigo-400">
            ADMIN PANEL
          </p>

          <h1 className="text-3xl font-bold">Admin Dashboard</h1>

          <p className="mt-2 text-gray-400">
            Manage your store and monitor its performance.
          </p>
        </div>

        <AdminRevenueCards />

        <section className="mb-10">
          <div className="mb-5">
            <h2 className="text-xl font-semibold">Order Overview</h2>
            <p className="mt-1 text-sm text-gray-400">
              Current order counts across your store.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {orderStatCards.map((card) => (
              <div
                key={card.key}
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-5"
              >
                <p className="text-sm font-medium text-gray-400">
                  {card.title}
                </p>

                <p className={`mt-3 text-3xl font-bold ${card.color}`}>
                  {stats.orderStats[card.key]}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <div className="mb-5">
            <h2 className="text-xl font-semibold">Store Overview</h2>
            <p className="mt-1 text-sm text-gray-400">
              Products and customers registered in your store.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <p className="text-sm font-medium text-gray-400">
                Total Products
              </p>
              <p className="mt-3 text-3xl font-bold text-white">
                {stats.storeStats.totalProducts}
              </p>
              <Link
                href="/admin/products"
                className="mt-3 inline-block text-sm text-indigo-400 hover:text-indigo-300"
              >
                Manage products →
              </Link>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <p className="text-sm font-medium text-gray-400">
                Total Customers
              </p>
              <p className="mt-3 text-3xl font-bold text-white">
                {stats.storeStats.totalCustomers}
              </p>
              <p className="mt-3 text-sm text-gray-500">
                Registered user accounts
              </p>
            </div>
          </div>
        </section>

        <section className="mb-10">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Recent Orders</h2>
              <p className="mt-1 text-sm text-gray-400">
                Latest 8 orders placed in your store.
              </p>
            </div>

            <Link
              href="/admin/orders"
              className="text-sm font-medium text-indigo-400 hover:text-indigo-300"
            >
              View all orders →
            </Link>
          </div>

          <div className="overflow-x-auto rounded-xl border border-zinc-800">
            <table className="w-full min-w-212.5 text-left text-sm">
              <thead className="bg-zinc-900 text-gray-400">
                <tr>
                  <th className="px-5 py-4 font-medium">Order Number</th>
                  <th className="px-5 py-4 font-medium">Customer</th>
                  <th className="px-5 py-4 font-medium">Date</th>
                  <th className="px-5 py-4 font-medium">Items</th>
                  <th className="px-5 py-4 font-medium">Total</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 font-medium">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                {stats.recentOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-gray-500"
                    >
                      No orders have been placed yet.
                    </td>
                  </tr>
                ) : (
                  stats.recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-zinc-900/70">
                      <td className="px-5 py-4 font-medium text-white">
                        {order.orderNumber}
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-gray-200">{order.customerName}</p>
                        <p className="mt-1 text-xs text-gray-500">
                          {order.customerEmail}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-gray-400">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="px-5 py-4 text-gray-300">
                        {order.itemsCount}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-gray-200">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(order.status)}`}
                        >
                          {formatStatus(order.status)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="font-medium text-indigo-400 hover:text-indigo-300"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mb-10">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Low Stock Products</h2>
              <p className="mt-1 text-sm text-gray-400">
                Active products with 5 or fewer units remaining.
              </p>
            </div>

            <Link
              href="/admin/products"
              className="text-sm font-medium text-indigo-400 hover:text-indigo-300"
            >
              Manage products →
            </Link>
          </div>

          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
            {stats.lowStockProducts.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-gray-500">
                No low-stock products. Your active products have sufficient
                stock.
              </p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {stats.lowStockProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                  >
                    <div>
                      <p className="font-medium text-gray-200">
                        {product.name}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {product.category} · {formatCurrency(product.price)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        product.stock === 0
                          ? "bg-red-500/10 text-red-400"
                          : "bg-orange-500/10 text-orange-400"
                      }`}
                    >
                      {product.stock === 0
                        ? "Out of stock"
                        : `${product.stock} left`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section>
          <div className="mb-5">
            <h2 className="text-xl font-semibold">Store Management</h2>
            <p className="mt-1 text-sm text-gray-400">
              Open a section to manage your store.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {adminSections.map((section) => (
              <div
                key={section.title}
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-6"
              >
                <h3 className="text-xl font-semibold">{section.title}</h3>

                <p className="mt-3 min-h-12 text-sm leading-6 text-gray-400">
                  {section.description}
                </p>

                <Link
                  href={section.href}
                  className="mt-6 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium transition hover:bg-indigo-500"
                >
                  {section.action} →
                </Link>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
