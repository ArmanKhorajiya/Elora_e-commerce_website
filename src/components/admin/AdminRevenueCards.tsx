"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
        <h2 className="text-lg font-semibold tracking-wide text-[#FBF9F4]">
          Revenue Overview
        </h2>
        <p className="mt-1 text-sm leading-6 text-[#FBF9F4]/50">
          Revenue is recorded when an order is delivered and adjusted when it is
          returned.
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-400/25 bg-rose-400/10 p-5 text-sm text-rose-300">
          {error}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {revenueCards.map((card) => (
            <Link
              key={card.key}
              href={`/admin/analytics?range=${card.key}`}
              className="group relative block overflow-hidden rounded-xl border border-[#C5A880]/20 bg-[#101A30] p-5 shadow-[0_8px_28px_rgba(0,0,0,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C5A880]/45"
            >
              <div
                aria-hidden="true"
                className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#C5A880]/6 blur-2xl transition-all duration-300 group-hover:bg-[#C5A880]/12"
              />

              <div className="relative">
                <p className="text-xs font-medium tracking-wide text-[#FBF9F4]/55">
                  {card.title}
                </p>

                <p className="mt-3 text-2xl font-semibold tracking-tight text-[#C5A880]">
                  {loading
                    ? "Loading..."
                    : formatCurrency(revenue?.[card.key] ?? 0)}
                </p>

                <div className="mt-4 h-px w-9 bg-[#C5A880]/55 transition-all duration-300 group-hover:w-14" />

                <p className="mt-3 text-[11px] text-[#FBF9F4]/40">
                  {card.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#C5A880] transition-colors group-hover:text-[#FBF9F4]">
                  View Details <span aria-hidden="true">→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
