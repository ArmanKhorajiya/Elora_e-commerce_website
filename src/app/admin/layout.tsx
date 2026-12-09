import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/get-user";

import "./admin-theme.css";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="admin-theme">
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center bg-[#0A1124] text-[#FBF9F4]/60">
            Loading admin panel...
          </div>
        }
      >
        <AdminAuthGuard>{children}</AdminAuthGuard>
      </Suspense>
    </div>
  );
}

async function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    redirect("/products");
  }

  return <>{children}</>;
}
