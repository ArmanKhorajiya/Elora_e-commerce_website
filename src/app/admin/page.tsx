import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/get-user";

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

export default async function AdminPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    redirect("/products");
  }

  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10">
          <p className="mb-2 text-sm font-medium text-indigo-400">
            ADMIN PANEL
          </p>

          <h1 className="text-3xl font-bold">Admin Dashboard</h1>

          <p className="mt-2 text-gray-400">
            Manage your store from one place.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {adminSections.map((section) => (
            <div
              key={section.title}
              className="rounded-xl border border-zinc-800 bg-zinc-950 p-6"
            >
              <h2 className="text-xl font-semibold">{section.title}</h2>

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
      </div>
    </main>
  );
}
