import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";
import RevenueEntry from "@/models/RevenueEntry";

import {
  getAnalyticsDateRange,
  getRevenueDateRanges,
  type AnalyticsPeriod,
} from "@/lib/date-ranges";
type RevenueRangeKey = "today" | "yesterday" | "thisWeek" | "lastWeek";
export async function getAdminAnalytics(
  period: AnalyticsPeriod,
  range?: RevenueRangeKey,
) {
  await connectDB();

  const now = new Date();
  const revenueRanges = getRevenueDateRanges(now);

  const selectedRange = range
    ? revenueRanges[range]
    : getAnalyticsDateRange(period, now);

  const revenueResult = await RevenueEntry.aggregate([
    {
      $facet: {
        today: [
          {
            $match: {
              createdAt: {
                $gte: revenueRanges.today.start,
                $lt: revenueRanges.today.end,
              },
            },
          },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ],
        yesterday: [
          {
            $match: {
              createdAt: {
                $gte: revenueRanges.yesterday.start,
                $lt: revenueRanges.yesterday.end,
              },
            },
          },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ],
        thisWeek: [
          {
            $match: {
              createdAt: {
                $gte: revenueRanges.thisWeek.start,
                $lt: revenueRanges.thisWeek.end,
              },
            },
          },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ],
        lastWeek: [
          {
            $match: {
              createdAt: {
                $gte: revenueRanges.lastWeek.start,
                $lt: revenueRanges.lastWeek.end,
              },
            },
          },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ],
        selectedPeriod: [
          {
            $match: {
              createdAt: {
                $gte: selectedRange.start,
                $lt: selectedRange.end,
              },
            },
          },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ],
      },
    },
  ]);

  const revenue = revenueResult[0];

  const getTotal = (result: Array<{ total: number }>): number =>
    result[0]?.total ?? 0;

  const orderResult = await Order.aggregate([
    {
      $match: {
        status: "delivered",
        createdAt: {
          $gte: selectedRange.start,
          $lt: selectedRange.end,
        },
      },
    },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalItemsSold: {
          $sum: {
            $sum: "$items.quantity",
          },
        },
      },
    },
  ]);

  const orderStats = orderResult[0] || {
    totalOrders: 0,
    totalItemsSold: 0,
  };

  return {
    period,
    startDate: selectedRange.start,
    endDate: selectedRange.end,
    totalRevenue: getTotal(revenue.selectedPeriod),
    totalOrders: orderStats.totalOrders,
    totalItemsSold: orderStats.totalItemsSold,
    revenueSummary: {
      today: getTotal(revenue.today),
      yesterday: getTotal(revenue.yesterday),
      thisWeek: getTotal(revenue.thisWeek),
      lastWeek: getTotal(revenue.lastWeek),
    },
  };
}

function getOrderTotal(order: {
  total?: number | null;
  totalAmount?: number | null;
  items: { price: number; quantity: number }[];
}): number {
  const total = Number(order.total);

  if (
    order.total !== null &&
    order.total !== undefined &&
    Number.isFinite(total) &&
    total >= 0
  ) {
    return total;
  }

  const totalAmount = Number(order.totalAmount);

  if (
    order.totalAmount !== null &&
    order.totalAmount !== undefined &&
    Number.isFinite(totalAmount) &&
    totalAmount >= 0
  ) {
    return totalAmount;
  }

  return order.items.reduce((sum, item) => {
    const price = Number(item.price);
    const quantity = Number(item.quantity);

    if (
      Number.isFinite(price) &&
      Number.isFinite(quantity) &&
      price >= 0 &&
      quantity >= 0
    ) {
      return sum + price * quantity;
    }

    return sum;
  }, 0);
}

export async function getAdminDashboardStats() {
  await connectDB();

  const [
    totalOrders,
    pendingOrders,
    inProgressOrders,
    deliveredOrders,
    cancelledOrRejectedOrders,
    waitingReturnRequests,
    returnedOrders,
    returnRejectedOrders,
    totalProducts,
    totalCustomers,
    recentOrders,
    lowStockProducts,
  ] = await Promise.all([
    Order.countDocuments({}),

    Order.countDocuments({ status: "pending" }),

    Order.countDocuments({
      status: { $in: ["confirmed", "shipped"] },
    }),

    Order.countDocuments({ status: "delivered" }),

    Order.countDocuments({
      status: { $in: ["cancelled", "rejected"] },
    }),

    Order.countDocuments({ status: "return_requested" }),

    Order.countDocuments({ status: "returned" }),

    Order.countDocuments({ status: "return_rejected" }),

    Product.countDocuments({}),

    User.countDocuments({ role: "user" }),

    Order.find({})
      .sort({ createdAt: -1 })
      .limit(8)
      .populate("user", "name email")
      .lean(),

    Product.find({
      isActive: true,
      stock: { $lte: 5 },
    })
      .select("name stock price images category")
      .sort({ stock: 1, name: 1 })
      .limit(8)
      .lean(),
  ]);

  return {
    orderStats: {
      total: totalOrders,
      pending: pendingOrders,
      inProgress: inProgressOrders,
      delivered: deliveredOrders,
      cancelledOrRejected: cancelledOrRejectedOrders,
      waitingReturns: waitingReturnRequests,
      returned: returnedOrders,
      returnRejected: returnRejectedOrders,
    },

    storeStats: {
      totalProducts,
      totalCustomers,
    },

    recentOrders: recentOrders.map((order) => {
      const customer = order.user as unknown as {
        name?: string;
        email?: string;
      } | null;

      return {
        id: order._id.toString(),
        orderNumber: order.orderNumber,
        customerName: customer?.name ?? "Unknown customer",
        customerEmail: customer?.email ?? "",
        createdAt: order.createdAt.toISOString(),
        itemsCount: order.items.reduce(
          (total, item) => total + item.quantity,
          0,
        ),
        total: getOrderTotal(order),
        status: order.status,
      };
    }),

    lowStockProducts: lowStockProducts.map((product) => ({
      id: product._id.toString(),
      name: product.name,
      category: product.category,
      stock: product.stock,
      price: product.price,
      image: product.images[0] ?? "",
    })),
  };
}
