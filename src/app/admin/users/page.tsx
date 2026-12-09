"use client";

import { useCallback, useEffect, useState } from "react";

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  totalUsers: number;
  totalPages: number;
}

const cardClass =
  "rounded-xl border border-[#C5A880]/20 bg-[#101A30] shadow-[0_8px_28px_rgba(0,0,0,0.16)]";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deletingId, setDeletingId] = useState("");

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    totalUsers: 0,
    totalPages: 0,
  });

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const response = await fetch(`/api/admin/users?${params}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load users");
      }

      setUsers(data.users || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchUsers();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [fetchUsers]);

  async function handleDeleteUser(user: UserRecord) {
    const confirmed = window.confirm(
      `Are you sure you want to delete the account of ${user.name} (${user.email})?\n\nThis action cannot be undone. Their historical orders will be retained.`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(user.id);
      setError("");
      setMessage("");

      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete user");
      }

      setMessage(`The account for ${user.name} was deleted successfully.`);

      if (users.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await fetchUsers();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete user");
    } finally {
      setDeletingId("");
    }
  }

  function formatDate(date: string) {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(new Date(date));
  }

  return (
    <main className="min-h-screen bg-[#0A1124] px-4 py-8 text-[#FBF9F4] sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 rounded-2xl border border-[#C5A880]/25 bg-linear-to-br from-[#17243D] via-[#101A30] to-[#0D1629] p-6 sm:p-8">
          <p className="mb-3 text-[10px] font-semibold tracking-[0.3em] text-[#C5A880] uppercase">
            ELORA · Administration
          </p>

          <h1 className="text-2xl font-semibold sm:text-3xl">
            User Management
          </h1>

          <p className="mt-2 text-sm text-[#FBF9F4]/60">
            View, search, and manage registered user accounts.
          </p>

          <div className="mt-5 h-px w-20 bg-[#C5A880]/70" />
        </header>

        <section className={`${cardClass} mb-6 p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#FBF9F4]/55">
                Total Registered Users
              </p>

              <p className="mt-2 text-3xl font-semibold text-[#C5A880]">
                {pagination.totalUsers}
              </p>
            </div>

            <p className="text-sm text-[#FBF9F4]/50">
              Showing {users.length} of {pagination.totalUsers} users
            </p>
          </div>
        </section>

        <section className={`${cardClass} mb-6 p-5`}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="w-full lg:max-w-xl">
              <label
                htmlFor="user-search"
                className="mb-2 block text-sm font-medium text-[#FBF9F4]/80"
              >
                Search Users
              </label>

              <input
                id="user-search"
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search by name or email..."
                className="w-full rounded-lg border border-[#C5A880]/25 bg-[#0A1124] px-4 py-3 text-sm text-[#FBF9F4] outline-none placeholder:text-[#FBF9F4]/30 focus:border-[#C5A880]"
              />
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="user-page-size"
                  className="mb-2 block text-xs text-[#FBF9F4]/55"
                >
                  Users per page
                </label>

                <select
                  id="user-page-size"
                  value={limit}
                  onChange={(event) => {
                    setLimit(Number(event.target.value));
                    setPage(1);
                  }}
                  className="rounded-lg border border-[#C5A880]/25 bg-[#0A1124] px-3 py-3 text-sm text-[#FBF9F4] outline-none focus:border-[#C5A880]"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>

              <button
                type="button"
                onClick={fetchUsers}
                disabled={loading || deletingId !== ""}
                className="rounded-lg border border-[#C5A880]/50 px-4 py-3 text-sm font-semibold text-[#C5A880] transition hover:bg-[#C5A880] hover:text-[#0A1124] disabled:opacity-50"
              >
                {loading ? "Loading..." : "Refresh"}
              </button>
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-400/25 bg-rose-400/10 p-4 text-sm text-rose-300">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-6 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-4 text-sm text-emerald-300">
            {message}
          </div>
        )}

        <section className="overflow-hidden rounded-xl border border-[#C5A880]/20 bg-[#101A30]">
          <div className="border-b border-[#C5A880]/15 p-5">
            <h2 className="font-semibold">Registered Users</h2>
            <p className="mt-1 text-xs text-[#FBF9F4]/45">
              Newest accounts appear first.
            </p>
          </div>

          {loading ? (
            <p className="p-10 text-center text-sm text-[#FBF9F4]/50">
              Loading users...
            </p>
          ) : users.length === 0 ? (
            <p className="p-10 text-center text-sm text-[#FBF9F4]/50">
              No users found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-225 text-left text-sm">
                <thead className="border-b border-[#C5A880]/15 bg-[#17243D] text-[#C5A880]">
                  <tr>
                    <th className="px-5 py-4 text-xs">USER</th>
                    <th className="px-5 py-4 text-xs">EMAIL ADDRESS</th>
                    <th className="px-5 py-4 text-xs">REGISTERED ON</th>
                    <th className="px-5 py-4 text-xs">ACCOUNT TYPE</th>
                    <th className="px-5 py-4 text-xs">ACTION</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#C5A880]/10">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-[#17243D]/60">
                      <td className="px-5 py-5 font-medium text-[#FBF9F4]/90">
                        {user.name}
                        <p className="mt-1 text-xs text-[#FBF9F4]/35">
                          ID: {user.id.slice(-8)}
                        </p>
                      </td>

                      <td className="px-5 py-5 text-[#FBF9F4]/65">
                        {user.email}
                      </td>

                      <td className="whitespace-nowrap px-5 py-5 text-[#FBF9F4]/60">
                        {formatDate(user.createdAt)}
                      </td>

                      <td className="px-5 py-5">
                        <span className="rounded-full border border-[#C5A880]/20 bg-[#C5A880]/10 px-3 py-1 text-xs text-[#C5A880]">
                          User
                        </span>
                      </td>

                      <td className="px-5 py-5">
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(user)}
                          disabled={deletingId !== ""}
                          className="rounded-lg border border-rose-400/35 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-400 hover:text-[#0A1124] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {deletingId === user.id
                            ? "Deleting..."
                            : "Delete User"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {!loading && pagination.totalPages > 0 && (
          <div
            className={`${cardClass} mt-6 flex flex-col items-center justify-between gap-4 p-4 sm:flex-row`}
          >
            <p className="text-sm text-[#FBF9F4]/50">
              Page {pagination.page} of {pagination.totalPages} ·{" "}
              {pagination.totalUsers} users
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                className="rounded-sm border border-[#C5A880]/30 px-4 py-2 text-xs text-[#C5A880] transition hover:bg-[#C5A880] hover:text-[#0A1124] disabled:cursor-not-allowed disabled:opacity-30"
              >
                Previous
              </button>

              {Array.from(
                { length: pagination.totalPages },
                (_, index) => index + 1,
              ).map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  aria-current={page === pageNumber ? "page" : undefined}
                  className={`rounded-sm border px-3 py-2 text-xs transition ${
                    page === pageNumber
                      ? "border-[#C5A880] bg-[#C5A880] text-[#0A1124]"
                      : "border-[#C5A880]/30 text-[#C5A880] hover:bg-[#C5A880]/10"
                  }`}
                >
                  {pageNumber}
                </button>
              ))}

              <button
                type="button"
                onClick={() =>
                  setPage((current) =>
                    Math.min(pagination.totalPages, current + 1),
                  )
                }
                disabled={page >= pagination.totalPages}
                className="rounded-sm border border-[#C5A880]/30 px-4 py-2 text-xs text-[#C5A880] transition hover:bg-[#C5A880] hover:text-[#0A1124] disabled:cursor-not-allowed disabled:opacity-30"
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
