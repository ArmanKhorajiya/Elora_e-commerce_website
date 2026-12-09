"use client";

import { usePathname } from "next/navigation";

import Footer from "@/components/layout/Footer";
import AdminFooter from "@/components/admin/AdminFooter";

export default function RoleAwareFooter() {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) {
    return <AdminFooter />;
  }

  return <Footer />;
}
