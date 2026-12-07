export default function ProductsPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground transition-colors duration-200 sm:px-6 sm:py-12 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <ProductList />
      </div>
    </main>
  );
}

import ProductList from "@/components/products/ProductList";
