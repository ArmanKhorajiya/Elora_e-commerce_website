import { Suspense } from "react";
import ProductsSidebar from "@/components/products/ProductsSidebar";

interface ProductsLayoutProps {
  children: React.ReactNode;
}

function SidebarFallback() {
  return (
    <div className="w-full animate-pulse rounded-xl border border-gray-200 bg-white p-5">
      <div className="mb-5 h-6 w-32 rounded bg-gray-200" />
      <div className="mb-4 h-10 rounded bg-gray-100" />
      <div className="mb-4 h-10 rounded bg-gray-100" />
      <div className="mb-4 h-10 rounded bg-gray-100" />
      <div className="h-24 rounded bg-gray-100" />
    </div>
  );
}

export default function ProductsLayout({ children }: ProductsLayoutProps) {
  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="w-full">
        <Suspense fallback={<SidebarFallback />}>
          <ProductsSidebar />
        </Suspense>
      </aside>

      <main className="min-w-0">{children}</main>
    </div>
  );
}
