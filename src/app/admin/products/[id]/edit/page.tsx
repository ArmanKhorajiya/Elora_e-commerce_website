import mongoose from "mongoose";
import { notFound } from "next/navigation";
import AdminProductsPage from "../../page";

export const instant = false;

type EditAdminProductPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditAdminProductPage({
  params,
}: EditAdminProductPageProps) {
  const { id } = await params;

  if (!mongoose.isValidObjectId(id)) {
    notFound();
  }

  return <AdminProductsPage key={id} initialMode="edit" productId={id} />;
}
