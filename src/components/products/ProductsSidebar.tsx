import { connection } from "next/server";
import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import ProductFilters from "@/components/products/ProductFilters";

export default async function ProductsSidebar() {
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
    <ProductFilters
      categories={categories}
      subCategories={subCategories}
      brands={brands}
      minProductPrice={minProductPrice}
      maxProductPrice={maxProductPrice}
    />
  );
}
