import mongoose from "mongoose";
import { notFound, redirect } from "next/navigation";

import OrderDetailsClient from "./OrderDetailsClient";
import { getCurrentUser } from "@/lib/auth/get-user";
import { getUserOrderById } from "@/lib/services/order.service";

type OrderDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function OrderDetailsPage({
  params,
}: OrderDetailsPageProps) {
  const { id } = await params;

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!mongoose.isValidObjectId(id)) {
    notFound();
  }

  const order = await getUserOrderById(id, user.id);

  if (!order) {
    notFound();
  }

  return <OrderDetailsClient />;
}
