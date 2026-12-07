import { connection } from "next/server";
import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import ProductFilters from "@/components/products/ProductFilters";

export default async function ProductsSidebar() {
  await connection();
  await connectDB();

  const [categoryData, brandData, priceData] = await Promise.all([
    Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: "$category",
          subCategories: { $addToSet: "$subCategory" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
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

  const categorySubCategories: Record<string, string[]> = {};

  for (const item of categoryData) {
    if (typeof item._id !== "string" || !item._id.trim()) continue;

    categorySubCategories[item._id] = (item.subCategories as unknown[])
      .filter(
        (value): value is string =>
          typeof value === "string" && value.trim().length > 0,
      )
      .sort((a, b) => a.localeCompare(b));
  }

  const categories = Object.keys(categorySubCategories);

  const brands = brandData.filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );

  const minProductPrice = priceData[0]?.minPrice ?? 0;
  const maxProductPrice = priceData[0]?.maxPrice ?? 0;

  return (
    <ProductFilters
      categories={categories}
      categorySubCategories={categorySubCategories}
      brands={brands}
      minProductPrice={minProductPrice}
      maxProductPrice={maxProductPrice}
    />
  );
}
