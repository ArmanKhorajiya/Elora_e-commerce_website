import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import RevenueEntry from "@/models/RevenueEntry";

import {
  getAnalyticsDateRange,
  getRevenueDateRanges,
  type AnalyticsPeriod,
} from "@/lib/date-ranges";

export async function getAdminAnalytics(period: AnalyticsPeriod) {
  await connectDB();

  const now = new Date();
  const revenueRanges = getRevenueDateRanges(now);
  const selectedRange = getAnalyticsDateRange(period, now);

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
          {
            $group: {
              _id: null,
              total: { $sum: "$amount" },
            },
          },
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
          {
            $group: {
              _id: null,
              total: { $sum: "$amount" },
            },
          },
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
          {
            $group: {
              _id: null,
              total: { $sum: "$amount" },
            },
          },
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
          {
            $group: {
              _id: null,
              total: { $sum: "$amount" },
            },
          },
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
          {
            $group: {
              _id: null,
              total: { $sum: "$amount" },
            },
          },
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
