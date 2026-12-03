import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/get-user";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    redirect("/products");
  }

  return <>{children}</>;
}
