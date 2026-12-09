"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

type Period = "daily" | "weekly" | "monthly" | "quarterly" | "yearly";

interface AnalyticsData {
  period: Period;
  startDate: string;
  endDate: string;
  totalRevenue: number;
  totalOrders: number;
  totalItemsSold: number;
  revenueSummary: {
    today: number;
    yesterday: number;
    thisWeek: number;
    lastWeek: number;
  };
}

const periods: { label: string; value: Period }[] = [
  { label: "Daily", value: "daily" },
  { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" },
  { label: "Quarterly", value: "quarterly" },
  { label: "Yearly", value: "yearly" },
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function AdminAnalyticsPage() {
  const [period, setPeriod] = useState<Period>("monthly");
  const searchParams = useSearchParams();
  const range = searchParams.get("range");
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const query = new URLSearchParams({ period });

      if (range) {
        query.set("range", range);
      }

      const response = await fetch(`/api/admin/analytics?${query.toString()}`, {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch analytics");
      }

      setAnalytics(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [period, range]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchAnalytics();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [fetchAnalytics]);

  const revenueCards = [
    {
      title: "Today's Revenue",
      value: analytics ? formatCurrency(analytics.revenueSummary.today) : "₹0",
      description: "Revenue recorded today",
    },
    {
      title: "Yesterday's Revenue",
      value: analytics
        ? formatCurrency(analytics.revenueSummary.yesterday)
        : "₹0",
      description: "Revenue recorded yesterday",
    },
    {
      title: "This Week's Revenue",
      value: analytics
        ? formatCurrency(analytics.revenueSummary.thisWeek)
        : "₹0",
      description: "Monday until now",
    },
    {
      title: "Last Week's Revenue",
      value: analytics
        ? formatCurrency(analytics.revenueSummary.lastWeek)
        : "₹0",
      description: "Previous Monday to Sunday",
    },
  ];

  const cards = [
    {
      title: "Selected Period Revenue",
      value: analytics ? formatCurrency(analytics.totalRevenue) : "₹0",
      description: "Net revenue from the ledger",
      icon: "₹",
    },
    {
      title: "Delivered Orders",
      value: analytics?.totalOrders ?? 0,
      description: "Delivered within selected period",
      icon: "📦",
    },
    {
      title: "Items Sold",
      value: analytics?.totalItemsSold ?? 0,
      description: "Product quantity in delivered orders",
      icon: "🛍️",
    },
  ];

  return (
    <main className="min-h-screen bg-black px-4 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-medium uppercase tracking-widest text-blue-400">
              Admin Panel
            </p>

            <h1 className="text-3xl font-bold sm:text-4xl">
              Revenue Analytics
            </h1>

            <p className="mt-2 text-gray-400">
              Track your store&apos;s revenue and sales performance.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchAnalytics}
            disabled={loading}
            className="rounded-xl border border-gray-700 px-5 py-3 text-sm font-medium transition hover:border-gray-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh Analytics"}
          </button>
        </div>

        <div className="mb-8 rounded-2xl border border-gray-800 bg-gray-950 p-5">
          <label
            htmlFor="analytics-period"
            className="mb-3 block text-sm font-medium text-gray-300"
          >
            Analytics Period
          </label>

          <select
            id="analytics-period"
            value={period}
            onChange={(event) => setPeriod(event.target.value as Period)}
            className="w-full rounded-xl border border-gray-700 bg-gray-900 px-4 py-3 text-white outline-none transition focus:border-blue-500 sm:max-w-xs"
          >
            {periods.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        <section className="mb-10">
          <div className="mb-5">
            <h2 className="text-xl font-semibold">Revenue Overview</h2>
            <p className="mt-1 text-sm text-gray-400">
              Revenue is calculated from recorded sales and refunds.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {revenueCards.map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-gray-800 bg-gray-950 p-6 transition hover:border-gray-700"
              >
                <p className="text-sm text-gray-400">{card.title}</p>

                <p className="mt-4 wrap-break-word text-2xl font-bold sm:text-3xl">
                  {loading && !analytics ? "Loading..." : card.value}
                </p>

                <p className="mt-3 text-sm text-gray-500">{card.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-5">
            <h2 className="text-xl font-semibold">Selected Period Details</h2>
            <p className="mt-1 text-sm text-gray-400">
              Detailed figures for your selected period.
            </p>
          </div>

          {loading && !analytics ? (
            <div className="grid gap-5 md:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-48 animate-pulse rounded-2xl border border-gray-800 bg-gray-950"
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              {cards.map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-gray-800 bg-gray-950 p-6 transition hover:border-gray-700"
                >
                  <div className="mb-6 flex items-center justify-between">
                    <p className="text-sm text-gray-400">{card.title}</p>

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-lg text-blue-400">
                      {card.icon}
                    </div>
                  </div>

                  <p className="wrap-break-word text-3xl font-bold sm:text-4xl">
                    {card.value}
                  </p>

                  <p className="mt-3 text-sm text-gray-500">
                    {card.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {analytics && (
          <div className="mt-8 rounded-2xl border border-gray-800 bg-gray-950 p-6">
            <h2 className="text-lg font-semibold">Period Summary</h2>

            <p className="mt-2 text-sm text-gray-400">
              From{" "}
              {new Date(analytics.startDate).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "Asia/Kolkata",
              })}{" "}
              until{" "}
              {new Date(analytics.endDate).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "Asia/Kolkata",
              })}
            </p>

            <p className="mt-4 text-sm text-gray-500">
              Net revenue includes SALE entries and subtracts REFUND entries
              recorded within the selected period.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
