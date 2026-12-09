import Link from "next/link";

const adminLinks = [
  { label: "Dashboard", href: "/admin" },
  { label: "Manage Products", href: "/admin/products" },
  { label: "Manage Orders", href: "/admin/orders" },
  { label: "Manage Users", href: "/admin/users" },
  { label: "Analytics", href: "/admin/analytics" },
];

export default function AdminFooter() {
  return (
    <footer className="border-t border-gray-800 bg-gray-950 text-gray-300">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-10 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div>
            <Link
              href="/admin"
              className="text-xl font-bold tracking-[0.2em] text-white"
            >
              ELORA <span className="text-indigo-400">ADMIN</span>
            </Link>

            <p className="mt-3 max-w-md text-sm leading-6 text-gray-400">
              Store administration and management dashboard.
            </p>
          </div>

          <nav aria-label="Admin footer navigation">
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-500">
              Administration
            </p>

            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {adminLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm text-gray-400 transition hover:text-indigo-400"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </nav>
        </div>

        <div className="flex flex-col gap-2 border-t border-gray-800 pt-5 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 ELORA. All rights reserved.</p>
          <p className="tracking-wider">STORE MANAGEMENT PORTAL</p>
        </div>
      </div>
    </footer>
  );
}
