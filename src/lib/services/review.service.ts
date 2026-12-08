import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Review from "@/models/Review";

async function recalculateProductRating(
  productId: mongoose.Types.ObjectId,
  session: mongoose.ClientSession,
) {
  const ratingStats = await Review.aggregate([
    { $match: { product: productId } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: "$rating" },
        totalReviews: { $sum: 1 },
      },
    },
  ]).session(session);

  await Product.updateOne(
    { _id: productId },
    {
      $set: {
        rating: Math.round((ratingStats[0]?.averageRating ?? 0) * 10) / 10,
        numReviews: ratingStats[0]?.totalReviews ?? 0,
      },
    },
    { session },
  );
}

export async function getProductReviews(productId: string) {
  await connectDB();

  const product = await Product.findOne({
    _id: productId,
    isActive: true,
  })
    .select("_id")
    .lean();

  if (!product) {
    throw new Error("PRODUCT_NOT_FOUND");
  }

  return Review.find({ product: productId })
    .populate("user", "name")
    .select("rating comment isVerifiedPurchase createdAt user")
    .sort({ createdAt: -1 })
    .lean();
}

export async function getOrderReviews(orderId: string, userId: string) {
  await connectDB();

  const order = await Order.findOne({
    _id: orderId,
    user: new mongoose.Types.ObjectId(userId),
  })
    .select("_id items.product")
    .lean();

  if (!order) {
    throw new Error("ORDER_NOT_FOUND");
  }

  const productIds = order.items.map((item) => item.product);

  if (productIds.length === 0) {
    return [];
  }

  return Review.find({
    user: new mongoose.Types.ObjectId(userId),
    product: { $in: productIds },
  })
    .populate("product", "name")
    .sort({ createdAt: -1 })
    .lean();
}

type CreateOrderReviewInput = {
  orderId: string;
  userId: string;
  productId: string;
  rating: number;
  comment: string;
};

export async function createOrderReview(input: CreateOrderReviewInput) {
  await connectDB();

  const session = await mongoose.startSession();
  let createdReview: unknown = null;

  try {
    await session.withTransaction(async () => {
      const userId = new mongoose.Types.ObjectId(input.userId);
      const productId = new mongoose.Types.ObjectId(input.productId);

      const order = await Order.findOne({
        _id: input.orderId,
        user: userId,
      }).session(session);

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      if (order.status !== "delivered") {
        throw new Error("ORDER_NOT_DELIVERED");
      }

      const productBelongsToOrder = order.items.some(
        (item) => item.product.toString() === input.productId,
      );

      if (!productBelongsToOrder) {
        throw new Error("PRODUCT_NOT_IN_ORDER");
      }

      const existingReview = await Review.findOne({
        user: userId,
        product: productId,
      }).session(session);

      if (existingReview) {
        throw new Error("REVIEW_ALREADY_EXISTS");
      }

      const [review] = await Review.create(
        [
          {
            user: userId,
            product: productId,
            order: order._id,
            rating: input.rating,
            comment: input.comment,
            isVerifiedPurchase: true,
          },
        ],
        { session },
      );

      await recalculateProductRating(productId, session);

      createdReview = review;
    });

    return createdReview;
  } finally {
    await session.endSession();
  }
}

type UpdateUserReviewInput = {
  reviewId: string;
  userId: string;
  rating: number;
  comment: string;
};

export async function updateUserReview(input: UpdateUserReviewInput) {
  await connectDB();

  const session = await mongoose.startSession();
  let updatedReview: unknown = null;

  try {
    await session.withTransaction(async () => {
      const userId = new mongoose.Types.ObjectId(input.userId);

      const review = await Review.findOneAndUpdate(
        {
          _id: input.reviewId,
          user: userId,
        },
        {
          $set: {
            rating: input.rating,
            comment: input.comment,
          },
        },
        {
          new: true,
          runValidators: true,
          session,
        },
      );

      if (!review) {
        throw new Error("REVIEW_NOT_FOUND");
      }

      await recalculateProductRating(review.product, session);

      updatedReview = review;
    });

    return updatedReview;
  } finally {
    await session.endSession();
  }
}

export async function deleteUserReview(reviewId: string, userId: string) {
  await connectDB();

  const session = await mongoose.startSession();
  let deletedProductId = "";

  try {
    await session.withTransaction(async () => {
      const review = await Review.findOne({
        _id: reviewId,
        user: new mongoose.Types.ObjectId(userId),
      }).session(session);

      if (!review) {
        throw new Error("REVIEW_NOT_FOUND");
      }

      deletedProductId = review.product.toString();

      await Review.deleteOne(
        {
          _id: review._id,
          user: new mongoose.Types.ObjectId(userId),
        },
        { session },
      );

      await recalculateProductRating(review.product, session);
    });

    return deletedProductId;
  } finally {
    await session.endSession();
  }
}

export async function getAdminReviews() {
  await connectDB();

  return Review.find()
    .populate("user", "name email")
    .populate("product", "name images price")
    .populate("order", "_id")
    .sort({ createdAt: -1 })
    .lean();
}

export async function deleteReviewAndUpdateProduct(reviewId: string) {
  await connectDB();

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const review = await Review.findById(reviewId).session(session);

      if (!review) {
        throw new Error("REVIEW_NOT_FOUND");
      }

      await Review.deleteOne({ _id: review._id }, { session });

      await recalculateProductRating(review.product, session);
    });
  } finally {
    await session.endSession();
  }
}
