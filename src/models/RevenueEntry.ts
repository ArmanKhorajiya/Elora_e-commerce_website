import mongoose, { Schema, type Document, type Model } from "mongoose";

export type RevenueEntryType = "SALE" | "REFUND";

export interface IRevenueEntry extends Document {
  order: mongoose.Types.ObjectId;
  type: RevenueEntryType;
  amount: number;
  createdAt: Date;
}

const revenueEntrySchema = new Schema<IRevenueEntry>(
  {
    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    type: {
      type: String,
      enum: ["SALE", "REFUND"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  },
);

// One sale and one refund at most per order.
revenueEntrySchema.index({ order: 1, type: 1 }, { unique: true });
revenueEntrySchema.index({ createdAt: -1 });

const RevenueEntry: Model<IRevenueEntry> =
  mongoose.models.RevenueEntry ||
  mongoose.model<IRevenueEntry>("RevenueEntry", revenueEntrySchema);

export default RevenueEntry;
