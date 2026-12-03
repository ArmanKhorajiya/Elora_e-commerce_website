import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth/jwt";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get("auth-token")?.value;

  const isDashboardRoute =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  const isAuthPage = pathname === "/login" || pathname === "/signup";

  // Protect dashboard and admin routes
  if (isDashboardRoute || isAdminRoute) {
    if (!token) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    const payload = await verifyToken(token);

    if (!payload) {
      const response = NextResponse.redirect(new URL("/login", request.url));

      response.cookies.delete("auth-token");

      return response;
    }

    // Only admins can access admin routes
    if (isAdminRoute && payload.role !== "admin") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  // Redirect authenticated users away from login/signup
  if (isAuthPage && token) {
    const payload = await verifyToken(token);

    if (payload) {
      const destination = payload.role === "admin" ? "/admin" : "/dashboard";

      return NextResponse.redirect(new URL(destination, request.url));
    }

    const response = NextResponse.next();
    response.cookies.delete("auth-token");

    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/login", "/signup"],
};
