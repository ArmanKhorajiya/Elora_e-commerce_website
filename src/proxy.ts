import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const proxy = auth((request) => {
  const { pathname } = request.nextUrl;
  const user = request.auth?.user;

  const isDashboardRoute =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  const isAuthPage = pathname === "/login" || pathname === "/signup";

  // Protect dashboard and admin routes.
  if (isDashboardRoute || isAdminRoute) {
    if (!user) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    // Only admins can access admin routes.
    if (isAdminRoute && user.role !== "admin") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  // Redirect authenticated users away from login and signup.
  if (isAuthPage && user) {
    const destination = user.role === "admin" ? "/admin" : "/dashboard";

    return NextResponse.redirect(new URL(destination, request.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/login", "/signup"],
};
