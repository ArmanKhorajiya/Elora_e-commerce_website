import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { getCurrentUser } from "@/lib/auth/get-user";

const accountLinks = [
  { href: "/orders", label: "My Orders" },
  { href: "/profile", label: "My Profile" },
  { href: "/wishlist", label: "My Wishlist" },
];

function AccountLoading() {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <div>
            <div className="mb-8">
              <h1 className="text-2xl font-bold">My Account</h1>
              <p className="mt-2 text-sm text-gray-400">
                Loading your account...
              </p>
            </div>

            <aside className="h-fit rounded-xl border border-gray-800 bg-gray-900 p-4">
              <div className="h-4 w-20 animate-pulse rounded bg-gray-700" />
              <div className="mt-5 space-y-3">
                <div className="h-10 animate-pulse rounded-lg bg-gray-800" />
                <div className="h-10 animate-pulse rounded-lg bg-gray-800" />
                <div className="h-10 animate-pulse rounded-lg bg-gray-800" />
              </div>
            </aside>
          </div>

          <section className="min-h-64 rounded-xl border border-gray-800 bg-gray-900 p-6">
            <div className="h-5 w-40 animate-pulse rounded bg-gray-700" />
            <div className="mt-5 h-4 w-full animate-pulse rounded bg-gray-800" />
            <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-gray-800" />
          </section>
        </div>
      </div>
    </div>
  );
}

async function AccountContent({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <div>
            <div className="mb-8">
              <h1 className="text-2xl font-bold">My Account</h1>
              <p className="mt-2 text-sm text-gray-400">
                Manage your orders and personal information.
              </p>
            </div>

            <aside className="h-fit rounded-xl border border-gray-800 bg-gray-900 p-4">
              <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                Account
              </p>

              <nav className="space-y-1">
                {accountLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="block rounded-lg px-3 py-3 text-sm font-medium text-gray-300 transition hover:bg-gray-800 hover:text-white"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </aside>
          </div>

          <section className="min-w-0">{children}</section>
        </div>
      </div>
    </div>
  );
}

export default function AccountLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<AccountLoading />}>
      <AccountContent>{children}</AccountContent>
    </Suspense>
  );
}
