import type { Metadata } from "next";
import { WishlistProvider } from "@/content/WishlistContext";
import { CartProvider } from "@/content/CartContext";
import Navbar from "@/components/layout/Navbar";
import "./globals.css";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Product Management",
  description: "Product management and e-commerce application",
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
          <WishlistProvider>
            <CartProvider>
              <Navbar />
              {children}
            </CartProvider>
          </WishlistProvider>
        </Suspense>
      </body>
    </html>
  );
}
