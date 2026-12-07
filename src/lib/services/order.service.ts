import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Cart from "@/models/Cart";
import Order, { type OrderStatus } from "@/models/Order";
import Product from "@/models/Product";
import RevenueEntry from "@/models/RevenueEntry";
import { isOrderStatusTransitionAllowed } from "@/lib/order-status";
import type { CreateOrderInput } from "@/lib/validations/order";

const RETURN_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

type ShippingAddress = CreateOrderInput["shippingAddress"];
type OrderItemInput = CreateOrderInput["items"][number];

type OrderItemData = {
  product: mongoose.Types.ObjectId;
  name: string;
  variant: string;
  price: number;
  quantity: number;
  image: string;
};

type OrderItemRecord = {
  productId: string;
  variant: string;
  quantity: number;
};

function combineOrderItems(items: OrderItemRecord[]) {
  const itemMap = new Map<string, OrderItemRecord>();
  const stockMap = new Map<string, number>();

  for (const item of items) {
    const variant = item.variant ?? "";
    const key = JSON.stringify([item.productId, variant]);

    const existing = itemMap.get(key);

    if (existing) {
      existing.quantity += item.quantity;
    } else {
      itemMap.set(key, {
        productId: item.productId,
        variant,
        quantity: item.quantity,
      });
    }

    stockMap.set(
      item.productId,
      (stockMap.get(item.productId) ?? 0) + item.quantity,
    );
  }

  return { itemMap, stockMap };
}

async function createOrderWithItems(
  userId: string,
  items: OrderItemRecord[],
  shippingAddress: ShippingAddress,
  clearDatabaseCart: boolean,
) {
  await connectDB();

  const session = await mongoose.startSession();
  let createdOrder: unknown = null;

  try {
    await session.withTransaction(async () => {
      let cartId: mongoose.Types.ObjectId | null = null;

      if (clearDatabaseCart) {
        const cart = await Cart.findOne({
          user: userId,
        }).session(session);

        if (!cart || cart.items.length === 0) {
          throw new Error("CART_EMPTY");
        }

        cartId = cart._id;

        items = cart.items.map((item) => ({
          productId: item.product.toString(),
          variant: item.variant ?? "",
          quantity: item.quantity,
        }));
      }

      if (items.length === 0) {
        throw new Error("CART_EMPTY");
      }

      const { itemMap, stockMap } = combineOrderItems(items);
      const productIds = [...stockMap.keys()];

      const products = await Product.find({
        _id: {
          $in: productIds.map((id) => new mongoose.Types.ObjectId(id)),
        },
        isActive: true,
      }).session(session);

      if (products.length !== productIds.length) {
        throw new Error("PRODUCT_UNAVAILABLE");
      }

      const productMap = new Map(
        products.map((product) => [product._id.toString(), product]),
      );

      const orderItems: OrderItemData[] = [];
      let totalAmount = 0;

      for (const item of itemMap.values()) {
        const product = productMap.get(item.productId);

        if (!product) {
          throw new Error("PRODUCT_NOT_FOUND");
        }

        if (product.variants.length > 0) {
          if (!item.variant) {
            throw new Error(`VARIANT_REQUIRED:${product.name}`);
          }

          if (!product.variants.includes(item.variant)) {
            throw new Error(`INVALID_VARIANT:${product.name}`);
          }
        } else if (item.variant) {
          throw new Error(`VARIANT_NOT_ALLOWED:${product.name}`);
        }

        totalAmount += product.price * item.quantity;

        orderItems.push({
          product: product._id,
          name: product.name,
          variant: item.variant,
          price: product.price,
          quantity: item.quantity,
          image: product.images[0] ?? "",
        });
      }

      for (const [productId, quantity] of stockMap) {
        const product = productMap.get(productId);

        if (!product || product.stock < quantity) {
          throw new Error(`INSUFFICIENT_STOCK:${product?.name ?? "product"}`);
        }
      }

      for (const [productId, quantity] of stockMap) {
        const result = await Product.updateOne(
          {
            _id: productId,
            isActive: true,
            stock: { $gte: quantity },
          },
          {
            $inc: { stock: -quantity },
          },
          { session },
        );

        if (result.modifiedCount !== 1) {
          throw new Error("STOCK_CHANGED");
        }
      }

      const userObjectId = new mongoose.Types.ObjectId(userId);

      const [order] = await Order.create(
        [
          {
            user: userObjectId,
            items: orderItems,
            shippingAddress,
            totalAmount: Math.round(totalAmount * 100) / 100,
            status: "pending",
            statusHistory: [
              {
                status: "pending",
                changedBy: userObjectId,
                role: "user",
                changedAt: new Date(),
              },
            ],
          },
        ],
        { session },
      );

      if (cartId) {
        await Cart.updateOne(
          { _id: cartId },
          { $set: { items: [] } },
          { session },
        );
      }

      createdOrder = order;
    });
  } finally {
    await session.endSession();
  }

  if (!createdOrder) {
    throw new Error("ORDER_CREATION_FAILED");
  }

  return createdOrder;
}

export async function createOrderFromCart(
  userId: string,
  shippingAddress: ShippingAddress,
) {
  return createOrderWithItems(userId, [], shippingAddress, true);
}

export async function createOrderFromItems(
  userId: string,
  input: CreateOrderInput,
) {
  const items = input.items.map((item: OrderItemInput) => ({
    productId: item.productId,
    variant: item.variant ?? "",
    quantity: item.quantity,
  }));

  return createOrderWithItems(userId, items, input.shippingAddress, false);
}

export async function getUserOrders(userId: string, page = 1, limit = 10) {
  await connectDB();

  const safePage = Math.max(1, page);
  const safeLimit = Math.min(20, Math.max(1, limit));
  const skip = (safePage - 1) * safeLimit;
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const filter = { user: userObjectId };

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),

    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      page: safePage,
      limit: safeLimit,
      totalOrders,
      totalPages: Math.ceil(totalOrders / safeLimit),
    },
  };
}

export async function getUserOrderById(orderId: string, userId: string) {
  await connectDB();

  return Order.findOne({
    _id: orderId,
    user: new mongoose.Types.ObjectId(userId),
  })
    .populate("items.product", "name price images")
    .lean();
}

export async function updateUserOrderStatus(
  orderId: string,
  userId: string,
  status: Extract<OrderStatus, "cancelled" | "return_requested">,
  reason: string,
) {
  await connectDB();

  const session = await mongoose.startSession();
  let updatedOrder = null;

  try {
    await session.withTransaction(async () => {
      const userObjectId = new mongoose.Types.ObjectId(userId);

      const order = await Order.findOne({
        _id: orderId,
        user: userObjectId,
      }).session(session);

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      if (!isOrderStatusTransitionAllowed(order.status, status)) {
        throw new Error(`INVALID_TRANSITION:${order.status}:${status}`);
      }

      if (status === "return_requested") {
        const deliveredAt =
          order.deliveredAt ??
          order.statusHistory.find((entry) => entry.status === "delivered")
            ?.changedAt;

        if (!deliveredAt) {
          throw new Error("DELIVERY_DATE_UNAVAILABLE");
        }

        const returnDeadline =
          new Date(deliveredAt).getTime() + RETURN_WINDOW_MS;

        if (Date.now() > returnDeadline) {
          throw new Error("RETURN_WINDOW_EXPIRED");
        }
      }

      const changedAt = new Date();

      const result = await Order.findOneAndUpdate(
        {
          _id: orderId,
          user: userObjectId,
          status: order.status,
        },
        {
          $set: { status },
          $push: {
            statusHistory: {
              status,
              changedBy: userObjectId,
              role: "user",
              note: reason,
              changedAt,
            },
          },
        },
        {
          new: true,
          session,
          runValidators: true,
        },
      );

      if (!result) {
        throw new Error("ORDER_STATUS_CONFLICT");
      }

      if (status === "cancelled") {
        for (const item of order.items) {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } },
            { session },
          );
        }
      }

      updatedOrder = result;
    });
  } finally {
    await session.endSession();
  }

  return updatedOrder;
}

export async function updateAdminOrderStatus(
  orderId: string,
  adminId: string,
  status: OrderStatus,
  reason: string,
) {
  await connectDB();

  const session = await mongoose.startSession();
  let updatedOrder = null;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      if (!isOrderStatusTransitionAllowed(order.status, status)) {
        throw new Error(`INVALID_TRANSITION:${order.status}:${status}`);
      }

      const changedAt = new Date();

      const result = await Order.findOneAndUpdate(
        {
          _id: orderId,
          status: order.status,
        },
        {
          $set: {
            status,
            ...(status === "delivered" ? { deliveredAt: changedAt } : {}),
          },
          $push: {
            statusHistory: {
              status,
              changedBy: new mongoose.Types.ObjectId(adminId),
              role: "admin",
              ...(reason ? { note: reason } : {}),
              changedAt,
            },
          },
        },
        {
          new: true,
          session,
          runValidators: true,
        },
      );

      if (!result) {
        throw new Error("ORDER_STATUS_CONFLICT");
      }

      if (
        status === "cancelled" ||
        status === "rejected" ||
        status === "returned"
      ) {
        for (const item of order.items) {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } },
            { session },
          );
        }
      }

      if (status === "delivered") {
        await RevenueEntry.create(
          [
            {
              order: order._id,
              type: "SALE",
              amount: order.totalAmount,
            },
          ],
          { session },
        );
      }

      if (status === "returned") {
        await RevenueEntry.create(
          [
            {
              order: order._id,
              type: "REFUND",
              amount: -order.totalAmount,
            },
          ],
          { session },
        );
      }

      updatedOrder = result;
    });
  } finally {
    await session.endSession();
  }

  return updatedOrder;
}
