"use client";

import { useEffect, useState } from "react";

interface RevenueSummary {
  today: number;
  yesterday: number;
  thisWeek: number;
  lastWeek: number;
}

const revenueCards = [
  {
    key: "today",
    title: "Today's Revenue",
    description: "Revenue recorded today",
  },
  {
    key: "yesterday",
    title: "Yesterday's Revenue",
    description: "Revenue recorded yesterday",
  },
  {
    key: "thisWeek",
    title: "This Week",
    description: "Revenue since Monday",
  },
  {
    key: "lastWeek",
    title: "Last Week",
    description: "Previous Monday to Sunday",
  },
] as const;

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);

export default function AdminRevenueCards() {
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
          throw new Error(data.message || "Failed to load revenue");
        }

        setRevenue(data.revenueSummary);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setLoading(false);
      }
    }

    fetchRevenue();
  }, []);

  return (
    <section className="mb-10">
      <div className="mb-5">
        <h2 className="text-xl font-semibold">Revenue Overview</h2>
        <p className="mt-1 text-sm text-gray-400">
          Revenue is recorded when an order is delivered and adjusted when it is
          returned.
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-900 bg-red-950/30 p-5 text-sm text-red-400">
          {error}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {revenueCards.map((card) => (
            <div
              key={card.key}
              className="rounded-xl border border-zinc-800 bg-zinc-950 p-5"
            >
              <p className="text-sm font-medium text-gray-400">{card.title}</p>

              <p className="mt-2 text-2xl font-bold text-white">
                {loading
                  ? "Loading..."
                  : formatCurrency(revenue?.[card.key] ?? 0)}
              </p>

              <p className="mt-2 text-xs text-gray-500">{card.description}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
