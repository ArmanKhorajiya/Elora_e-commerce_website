import { redirect } from "next/navigation";

import { getAuthenticatedUserId } from "@/lib/auth/get-user";
import LoginForm from "@/components/auth/login-form/LoginForm";

export const instant = false;

export default async function LoginPage() {
  const userId = await getAuthenticatedUserId();

  if (userId) {
    redirect("/auth-redirect");
  }

  return <LoginForm />;
}
