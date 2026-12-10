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
    title: "Manage Reviews",
    description:
      "View customer reviews, monitor product ratings, and manage feedback.",
    href: "/admin/reviews",
    action: "View Reviews",
  },
  {
    title: "Manage Users",
    description: "View and search registered user accounts.",
    href: "/admin/users",
    action: "View Users",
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
  {
    key: "total",
    title: "Total Orders",
    href: "/admin/orders?status=all",
    color: "text-[#FBF9F4]",
    accent: "bg-[#C5A880]",
  },
  {
    key: "pending",
    title: "Pending Orders",
    href: "/admin/orders?status=pending",
    color: "text-amber-300",
    accent: "bg-amber-400",
  },
  {
    key: "inProgress",
    title: "In Progress",
    href: "/admin/orders?status=confirmed,shipped",
    color: "text-sky-300",
    accent: "bg-sky-400",
  },
  {
    key: "delivered",
    title: "Delivered Orders",
    href: "/admin/orders?status=delivered",
    color: "text-emerald-300",
    accent: "bg-emerald-400",
  },
  {
    key: "cancelledOrRejected",
    title: "Cancelled / Rejected",
    href: "/admin/orders?status=cancelled,rejected",
    color: "text-rose-300",
    accent: "bg-rose-400",
  },
  {
    key: "waitingReturns",
    title: "Return Requests",
    href: "/admin/orders?status=return_requested",
    color: "text-orange-300",
    accent: "bg-orange-400",
  },
  {
    key: "returned",
    title: "Returned Orders",
    href: "/admin/orders?status=returned",
    color: "text-purple-300",
    accent: "bg-purple-400",
  },
  {
    key: "returnRejected",
    title: "Return Rejected",
    href: "/admin/orders?status=return_rejected",
    color: "text-gray-300",
    accent: "bg-gray-400",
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
      return "border-amber-400/20 bg-amber-400/10 text-amber-300";
    case "confirmed":
    case "shipped":
      return "border-sky-400/20 bg-sky-400/10 text-sky-300";
    case "delivered":
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
    case "cancelled":
    case "rejected":
      return "border-rose-400/20 bg-rose-400/10 text-rose-300";
    case "return_requested":
      return "border-orange-400/20 bg-orange-400/10 text-orange-300";
    case "returned":
      return "border-purple-400/20 bg-purple-400/10 text-purple-300";
    case "return_rejected":
      return "border-gray-400/20 bg-gray-400/10 text-gray-300";
    default:
      return "border-[#C5A880]/20 bg-[#C5A880]/10 text-[#C5A880]";
  }
}

const cardClass =
  "rounded-xl border border-[#C5A880]/20 bg-[#101A30] shadow-[0_8px_28px_rgba(0,0,0,0.16)]";

const sectionTitleClass = "text-lg font-semibold tracking-wide text-[#FBF9F4]";

const sectionDescriptionClass = "mt-1 text-sm leading-6 text-[#FBF9F4]/50";

export default async function AdminPage() {
  await connection();

  const stats = await getAdminDashboardStats();

  return (
    <main className="min-h-screen bg-[#0A1124] px-4 py-8 text-[#FBF9F4] sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Dashboard Header */}
        <header className="relative mb-9 overflow-hidden rounded-2xl border border-[#C5A880]/25 bg-linear-to-br from-[#17243D] via-[#101A30] to-[#0D1629] p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#C5A880]/10 blur-3xl"
          />
          <div className="relative">
            <p className="mb-3 text-[10px] font-semibold tracking-[0.3em] text-[#C5A880] uppercase">
              ELORA · Administration
            </p>
            <h1 className="text-2xl font-semibold tracking-wide text-[#FBF9F4] sm:text-3xl">
              Admin Dashboard
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#FBF9F4]/60">
              Manage your store, monitor orders, and keep track of your business
              performance.
            </p>
            <div className="mt-5 h-px w-20 bg-[#C5A880]/70" />
          </div>
        </header>

        {/* Revenue Overview */}
        <AdminRevenueCards />

        {/* Order Overview */}
        <section className="mb-10">
          <div className="mb-5">
            <h2 className={sectionTitleClass}>Order Overview</h2>
            <p className={sectionDescriptionClass}>
              Current order counts across your store.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {orderStatCards.map((card) => (
              <Link
                key={card.key}
                href={card.href}
                className={`${cardClass} group relative block overflow-hidden p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#C5A880]/40`}
              >
                <span
                  className={`absolute left-0 top-5 h-9 w-1 rounded-r-full ${card.accent}`}
                  aria-hidden="true"
                />
                <p className="text-xs font-medium tracking-wide text-[#FBF9F4]/55">
                  {card.title}
                </p>
                <p className={`mt-3 text-3xl font-semibold ${card.color}`}>
                  {stats.orderStats[card.key]}
                </p>
                <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#C5A880] transition-colors group-hover:text-[#FBF9F4]">
                  View Details <span aria-hidden="true">→</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Store Overview */}
        <section className="mb-10">
          <div className="mb-5">
            <h2 className={sectionTitleClass}>Store Overview</h2>
            <p className={sectionDescriptionClass}>
              Products and customers registered in your store.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div
              className={`${cardClass} p-6 transition-colors hover:border-[#C5A880]/40`}
            >
              <p className="text-xs font-medium tracking-wide text-[#FBF9F4]/55">
                Total Products
              </p>
              <p className="mt-3 text-3xl font-semibold text-[#C5A880]">
                {stats.storeStats.totalProducts}
              </p>
              <Link
                href="/admin/products"
                className="mt-4 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#C5A880] transition-colors hover:text-[#FBF9F4]"
              >
                Manage products <span aria-hidden="true">→</span>
              </Link>
            </div>

            <Link
              href="/admin/users"
              className={`${cardClass} group block p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#C5A880]/45`}
            >
              <p className="text-xs font-medium tracking-wide text-[#FBF9F4]/55">
                Total Users
              </p>

              <p className="mt-3 text-3xl font-semibold text-[#C5A880]">
                {stats.storeStats.totalCustomers}
              </p>

              <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#C5A880] transition-colors group-hover:text-[#FBF9F4]">
                View Users <span aria-hidden="true">→</span>
              </span>
            </Link>
          </div>
        </section>

        {/* Recent Orders */}
        <section className="mb-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className={sectionTitleClass}>Recent Orders</h2>
              <p className={sectionDescriptionClass}>
                Latest 8 orders placed in your store.
              </p>
            </div>

            <Link
              href="/admin/orders"
              className="text-xs font-semibold tracking-wide text-[#C5A880] transition-colors hover:text-[#FBF9F4]"
            >
              View all orders →
            </Link>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#C5A880]/20 bg-[#101A30]">
            <table className="w-full min-w-212.5 text-left text-sm">
              <thead className="border-b border-[#C5A880]/15 bg-[#17243D] text-[#C5A880]">
                <tr>
                  <th className="px-5 py-4 text-xs font-semibold tracking-wider">
                    Order Number
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold tracking-wider">
                    Customer
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold tracking-wider">
                    Date
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold tracking-wider">
                    Items
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold tracking-wider">
                    Total
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold tracking-wider">
                    Status
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#C5A880]/10">
                {stats.recentOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-sm text-[#FBF9F4]/40"
                    >
                      No orders have been placed yet.
                    </td>
                  </tr>
                ) : (
                  stats.recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="transition-colors hover:bg-[#17243D]/70"
                    >
                      <td className="px-5 py-4 font-medium text-[#FBF9F4]">
                        {order.orderNumber}
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-[#FBF9F4]/85">
                          {order.customerName}
                        </p>
                        <p className="mt-1 text-xs text-[#FBF9F4]/40">
                          {order.customerEmail}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-[#FBF9F4]/55">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="px-5 py-4 text-[#FBF9F4]/70">
                        {order.itemsCount}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-medium text-[#FBF9F4]/90">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-medium ${getStatusStyle(order.status)}`}
                        >
                          {formatStatus(order.status)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="whitespace-nowrap text-xs font-semibold text-[#C5A880] transition-colors hover:text-[#FBF9F4]"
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

        {/* Low Stock Products */}
        <section className="mb-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className={sectionTitleClass}>Low Stock Products</h2>
              <p className={sectionDescriptionClass}>
                Active products with 5 or fewer units remaining.
              </p>
            </div>

            <Link
              href="/admin/products"
              className="text-xs font-semibold tracking-wide text-[#C5A880] transition-colors hover:text-[#FBF9F4]"
            >
              Manage products →
            </Link>
          </div>

          <div className={`${cardClass} overflow-hidden`}>
            {stats.lowStockProducts.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-[#FBF9F4]/45">
                No low-stock products. Your active products have sufficient
                stock.
              </p>
            ) : (
              <div className="divide-y divide-[#C5A880]/10">
                {stats.lowStockProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#17243D]/50"
                  >
                    <div>
                      <p className="font-medium text-[#FBF9F4]/90">
                        {product.name}
                      </p>
                      <p className="mt-1 text-xs text-[#FBF9F4]/45">
                        {product.category} · {formatCurrency(product.price)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                        product.stock === 0
                          ? "border-rose-400/20 bg-rose-400/10 text-rose-300"
                          : "border-orange-400/20 bg-orange-400/10 text-orange-300"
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

        {/* Store Management */}
        <section>
          <div className="mb-5">
            <h2 className={sectionTitleClass}>Store Management</h2>
            <p className={sectionDescriptionClass}>
              Open a section to manage your store.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {adminSections.map((section) => (
              <div
                key={section.title}
                className={`${cardClass} group p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#C5A880]/45 hover:shadow-[0_12px_32px_rgba(0,0,0,0.25)]`}
              >
                <div className="mb-5 h-1 w-10 rounded-full bg-[#C5A880]/70 transition-all duration-300 group-hover:w-16" />
                <h3 className="text-lg font-semibold text-[#FBF9F4]">
                  {section.title}
                </h3>

                <p className="mt-3 min-h-12 text-sm leading-6 text-[#FBF9F4]/50">
                  {section.description}
                </p>

                <Link
                  href={section.href}
                  className="mt-6 inline-flex items-center gap-2 rounded-sm border border-[#C5A880]/55 bg-[#C5A880] px-4 py-2.5 text-[10px] font-bold tracking-[0.16em] text-[#0A1124] uppercase transition-all duration-300 hover:border-[#FBF9F4] hover:bg-[#FBF9F4]"
                >
                  {section.action} <span aria-hidden="true">→</span>
                </Link>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
