import ProductList from "@/components/products/ProductList";

export default function ProductsPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <ProductList />
      </div>
    </main>
  );
}
