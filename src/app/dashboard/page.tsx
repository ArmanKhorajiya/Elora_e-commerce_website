import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/get-user";

export const instant = false;

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role === "admin") {
    redirect("/admin");
  }

  redirect("/products");
}
