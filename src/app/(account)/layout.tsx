import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { getCurrentUser } from "@/lib/auth/get-user";

const accountLinks = [
  { href: "/orders", label: "My Orders" },
  { href: "/profile", label: "My Profile" },
  { href: "/wishlist", label: "My Wishlist" },
];

export default async function AccountLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Wait for the incoming request before accessing authentication headers.
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">My Account</h1>
          <p className="mt-2 text-sm text-gray-400">
            Manage your orders and personal information.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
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

          <section className="min-w-0">{children}</section>
        </div>
      </div>
    </div>
  );
}
