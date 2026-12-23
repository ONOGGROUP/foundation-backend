import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IPayment extends Document {
  donorId: Types.ObjectId | null;
  amount: number;
  currency: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  status: string;
  paymentMethod?: string;
  isDemoMode?: boolean;
  failureReason?: string;
  paidAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    donorId: {
      type: Schema.Types.ObjectId,
      ref: "Donor",
      default: null,
    },
    amount: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: "INR",
    },
    razorpayOrderId: String,
    razorpayPaymentId: String,
    razorpaySignature: String,
    status: {
      type: String,
      default: "created",
    },
    paymentMethod: {
      type: String,
      default: "unknown",
    },
    isDemoMode: {
      type: Boolean,
      default: false,
    },
    failureReason: String,
    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "payments",
  }
);

export const Payment =
  (mongoose.models.Payment as mongoose.Model<IPayment> | undefined) ??
  mongoose.model<IPayment>("Payment", paymentSchema);

export default Payment;
