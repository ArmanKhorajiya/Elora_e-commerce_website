import { connection } from "next/server";
import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import ProductFilters from "@/components/products/ProductFilters";

interface ProductsLayoutProps {
  children: React.ReactNode;
}

export default async function ProductsLayout({
  children,
}: ProductsLayoutProps) {
  await connection();
  await connectDB();

  const [categoryData, subCategoryData, brandData, priceData] =
    await Promise.all([
      Product.distinct("category", { isActive: true }),
      Product.distinct("subCategory", { isActive: true }),
      Product.distinct("brand", { isActive: true }),
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: null,
            minPrice: { $min: "$price" },
            maxPrice: { $max: "$price" },
          },
        },
      ]),
    ]);

  const categories = categoryData.filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );

  const subCategories = subCategoryData.filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );

  const brands = brandData.filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );

  const minProductPrice = priceData[0]?.minPrice ?? 0;
  const maxProductPrice = priceData[0]?.maxPrice ?? 0;

  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="w-full">
        <ProductFilters
          categories={categories}
          subCategories={subCategories}
          brands={brands}
          minProductPrice={minProductPrice}
          maxProductPrice={maxProductPrice}
        />
      </aside>

      <main className="min-w-0">{children}</main>
    </div>
  );
}
