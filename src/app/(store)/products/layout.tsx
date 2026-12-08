import { Suspense } from "react";
import ProductsSidebar from "@/components/products/ProductsSidebar";

interface ProductsLayoutProps {
  children: React.ReactNode;
}

function SidebarFallback() {
  return (
    <div className="w-full animate-pulse rounded-2xl border border-(--border) bg-(--surface) p-5">
      <div className="mb-5 h-6 w-32 rounded bg-(--surface-muted)" />
      <div className="mb-4 h-10 rounded bg-(--surface-muted)" />
      <div className="mb-4 h-10 rounded bg-(--surface-muted)" />
      <div className="mb-4 h-10 rounded bg-(--surface-muted)" />
      <div className="h-24 rounded bg-(--surface-muted)" />
    </div>
  );
}

export default function ProductsLayout({ children }: ProductsLayoutProps) {
  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-start gap-6 px-4 py-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">
      <div className="sticky top-20 z-30 max-h-[calc(100dvh-5.5rem)] w-full self-start overflow-y-auto overscroll-contain rounded-2xl lg:top-24 lg:max-h-[calc(100dvh-6.5rem)]">
        <Suspense fallback={<SidebarFallback />}>
          <ProductsSidebar />
        </Suspense>
      </div>

      <main className="min-w-0">{children}</main>
    </div>
  );
}
