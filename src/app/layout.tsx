import type { Metadata } from "next";
import { Suspense } from "react";
import { SessionProvider } from "next-auth/react";

import { WishlistProvider } from "@/content/WishlistContext";
import { CartProvider } from "@/content/CartContext";
import Navbar from "@/components/layout/Navbar";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ZENVORA",
    template: "%s | ZENVORA",
  },
  description:
    "Discover quality products and enjoy a seamless online shopping experience with ZENVORA.",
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
              </CartProvider>
            </WishlistProvider>
          </SessionProvider>
        </Suspense>
      </body>
    </html>
  );
}
