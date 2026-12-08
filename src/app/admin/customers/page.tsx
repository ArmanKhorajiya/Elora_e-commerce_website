"use client";

import { useCallback, useEffect, useState } from "react";

interface Customer {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  totalCustomers: number;
  totalPages: number;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}

const cardClass =
  "rounded-xl border border-[#C5A880]/20 bg-[#101A30] shadow-[0_8px_28px_rgba(0,0,0,0.16)]";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    totalCustomers: 0,
    totalPages: 0,
  });

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const response = await fetch(
        `/api/admin/customers?${params.toString()}`,
        { cache: "no-store" },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load customers");
      }

      setCustomers(data.customers || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  return (
    <main className="min-h-screen bg-[#0A1124] px-4 py-8 text-[#FBF9F4] sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <header className="mb-8 rounded-2xl border border-[#C5A880]/25 bg-linear-to-br from-[#17243D] via-[#101A30] to-[#0D1629] p-6 sm:p-8">
          <p className="mb-3 text-[10px] font-semibold tracking-[0.3em] text-[#C5A880] uppercase">
            ELORA · Administration
          </p>

          <h1 className="text-2xl font-semibold tracking-wide sm:text-3xl">
            Customer Management
          </h1>

          <p className="mt-2 text-sm leading-6 text-[#FBF9F4]/60">
            View and search registered customers in your store.
          </p>

          <div className="mt-5 h-px w-20 bg-[#C5A880]/70" />
        </header>

        {/* Customer Count */}
        <section className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className={`${cardClass} p-5`}>
            <p className="text-xs font-medium tracking-wide text-[#FBF9F4]/55">
              Total Registered Customers
            </p>

            <p className="mt-3 text-3xl font-semibold text-[#C5A880]">
              {pagination.totalCustomers}
            </p>
          </div>

          <div className={`${cardClass} p-5`}>
            <p className="text-xs font-medium tracking-wide text-[#FBF9F4]/55">
              Customers Displayed
            </p>

            <p className="mt-3 text-3xl font-semibold text-[#C5A880]">
              {customers.length}
            </p>
          </div>
        </section>

        {/* Search */}
        <section className={`${cardClass} mb-6 p-5`}>
          <label
            htmlFor="customer-search"
            className="mb-3 block text-sm font-medium text-[#FBF9F4]/80"
          >
            Search Customers
          </label>

          <input
            id="customer-search"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search by customer name or email..."
            className="w-full rounded-lg border border-[#C5A880]/25 bg-[#0A1124] px-4 py-3 text-sm text-[#FBF9F4] outline-none placeholder:text-[#FBF9F4]/30 focus:border-[#C5A880] sm:max-w-xl"
          />

          <p className="mt-2 text-xs text-[#FBF9F4]/40">
            Search registered customer names and email addresses.
          </p>
        </section>

        {/* Errors */}
        {error && (
          <div className="mb-6 rounded-xl border border-rose-400/25 bg-rose-400/10 p-4 text-sm text-rose-300">
            {error}
          </div>
        )}

        {/* Customer Table */}
        <section className="overflow-hidden rounded-xl border border-[#C5A880]/20 bg-[#101A30]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C5A880]/15 p-5">
            <div>
              <h2 className="font-semibold text-[#FBF9F4]">
                Registered Customers
              </h2>

              <p className="mt-1 text-xs text-[#FBF9F4]/45">
                Latest registered customers appear first.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchCustomers}
              disabled={loading}
              className="rounded-sm border border-[#C5A880]/50 px-4 py-2 text-xs font-semibold tracking-wide text-[#C5A880] transition hover:bg-[#C5A880] hover:text-[#0A1124] disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-[#FBF9F4]/50">
              Loading customers...
            </div>
          ) : customers.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-medium text-[#FBF9F4]/80">
                No customers found.
              </p>

              <p className="mt-2 text-sm text-[#FBF9F4]/40">
                {search.trim()
                  ? "Try another name or email address."
                  : "Registered customers will appear here."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-175 text-left text-sm">
                <thead className="border-b border-[#C5A880]/15 bg-[#17243D] text-[#C5A880]">
                  <tr>
                    <th className="px-5 py-4 text-xs font-semibold tracking-wider">
                      Customer
                    </th>

                    <th className="px-5 py-4 text-xs font-semibold tracking-wider">
                      Email Address
                    </th>

                    <th className="px-5 py-4 text-xs font-semibold tracking-wider">
                      Registration Date
                    </th>

                    <th className="px-5 py-4 text-xs font-semibold tracking-wider">
                      Account Type
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#C5A880]/10">
                  {customers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="transition-colors hover:bg-[#17243D]/60"
                    >
                      <td className="px-5 py-5">
                        <p className="font-medium text-[#FBF9F4]/90">
                          {customer.name}
                        </p>

                        <p className="mt-1 text-xs text-[#FBF9F4]/35">
                          ID: {customer.id.slice(-8)}
                        </p>
                      </td>

                      <td className="px-5 py-5 text-[#FBF9F4]/65">
                        {customer.email}
                      </td>

                      <td className="whitespace-nowrap px-5 py-5 text-[#FBF9F4]/60">
                        {formatDate(customer.createdAt)}
                      </td>

                      <td className="px-5 py-5">
                        <span className="inline-flex rounded-full border border-[#C5A880]/20 bg-[#C5A880]/10 px-3 py-1 text-xs font-medium text-[#C5A880]">
                          Customer
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Pagination */}
        {!loading && pagination.totalPages > 1 && (
          <div
            className={`${cardClass} mt-6 flex flex-col items-center justify-between gap-4 p-4 sm:flex-row`}
          >
            <p className="text-sm text-[#FBF9F4]/50">
              Showing page {pagination.page} of {pagination.totalPages} (
              {pagination.totalCustomers} customers)
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                className="rounded-sm border border-[#C5A880]/30 px-4 py-2 text-xs font-semibold text-[#C5A880] transition hover:bg-[#C5A880] hover:text-[#0A1124] disabled:cursor-not-allowed disabled:opacity-30"
              >
                Previous
              </button>

              <span className="text-sm text-[#FBF9F4]/70">
                {pagination.page} / {pagination.totalPages}
              </span>

              <button
                type="button"
                onClick={() =>
                  setPage((current) =>
                    Math.min(pagination.totalPages, current + 1),
                  )
                }
                disabled={page >= pagination.totalPages}
                className="rounded-sm border border-[#C5A880]/30 px-4 py-2 text-xs font-semibold text-[#C5A880] transition hover:bg-[#C5A880] hover:text-[#0A1124] disabled:cursor-not-allowed disabled:opacity-30"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
