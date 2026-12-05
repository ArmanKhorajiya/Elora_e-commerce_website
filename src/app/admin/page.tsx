"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface RevenueSummary {
  today: number;
  yesterday: number;
  thisWeek: number;
  lastWeek: number;
}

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

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function AdminPage() {
  const [revenue, setRevenue] = useState<RevenueSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchRevenue() {
      try {
        const response = await fetch("/api/admin/analytics?period=monthly", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch revenue");
        }

        setRevenue(data.revenueSummary);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load revenue");
      } finally {
        setLoading(false);
      }
    }

    fetchRevenue();
  }, []);

  const revenueCards = [
    {
      title: "Today's Revenue",
      value: revenue ? formatCurrency(revenue.today) : "₹0",
      description: "Revenue recorded today",
    },
    {
      title: "Yesterday's Revenue",
      value: revenue ? formatCurrency(revenue.yesterday) : "₹0",
      description: "Revenue recorded yesterday",
    },
    {
      title: "This Week's Revenue",
      value: revenue ? formatCurrency(revenue.thisWeek) : "₹0",
      description: "Monday until now",
    },
    {
      title: "Last Week's Revenue",
      value: revenue ? formatCurrency(revenue.lastWeek) : "₹0",
      description: "Previous Monday to Sunday",
    },
  ];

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

        <section className="mb-10">
          <div className="mb-5">
            <h2 className="text-xl font-semibold">Revenue Overview</h2>
            <p className="mt-1 text-sm text-gray-400">
              Net revenue from recorded sales and refunds.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {revenueCards.map((card) => (
              <div
                key={card.title}
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-6"
              >
                <p className="text-sm text-gray-400">{card.title}</p>

                <p className="mt-4 wrap-break-word text-2xl font-bold">
                  {loading ? "Loading..." : card.value}
                </p>

                <p className="mt-3 text-sm text-gray-500">{card.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-5 text-xl font-semibold">Store Management</h2>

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
