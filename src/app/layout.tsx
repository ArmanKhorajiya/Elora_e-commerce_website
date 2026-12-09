import type { Metadata } from "next";
import { Suspense } from "react";
import { SessionProvider } from "next-auth/react";

import { WishlistProvider } from "@/content/WishlistContext";
import { CartProvider } from "@/content/CartContext";
import Navbar from "@/components/layout/Navbar";
import RoleAwareFooter from "@/components/layout/RoleAwareFooter";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ELORA",
    template: "%s | ELORA",
  },
  description:
    "Discover thoughtfully selected products and enjoy a seamless shopping experience with ELORA.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Suspense fallback={null}>
          <SessionProvider>
            <WishlistProvider>
              <CartProvider>
                <Navbar />
                {children}
                <RoleAwareFooter />
              </CartProvider>
            </WishlistProvider>
          </SessionProvider>
        </Suspense>
      </body>
    </html>
  );
}
