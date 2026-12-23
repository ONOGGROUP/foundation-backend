import mongoose, { Schema, type Document, type Types } from "mongoose";

export const EXPENSE_STATUSES = ["paid", "pending", "cancelled"] as const;
export type ExpenseStatus = (typeof EXPENSE_STATUSES)[number];

export interface IAdministrationExpense extends Document {
  expenseId: string;
  expenseDate: Date;
  category: string;
  amount: number;
  paymentMethod: string;
  vendorName: string;
  contactInfo: string;
  invoiceNumber: string;
  description: string;
  status: ExpenseStatus;
  createdBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const administrationExpenseSchema = new Schema<IAdministrationExpense>(
  {
    expenseId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    expenseDate: {
      type: Date,
      required: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    paymentMethod: {
      type: String,
      required: true,
      trim: true,
    },
    vendorName: {
      type: String,
      default: "",
      trim: true,
    },
    contactInfo: {
      type: String,
      default: "",
      trim: true,
    },
    invoiceNumber: {
      type: String,
      default: "",
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: EXPENSE_STATUSES,
      default: "paid",
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "administration_expenses",
  }
);

export const AdministrationExpense =
  (mongoose.models
    .AdministrationExpense as mongoose.Model<IAdministrationExpense> | undefined) ??
  mongoose.model<IAdministrationExpense>(
    "AdministrationExpense",
    administrationExpenseSchema
  );

export default AdministrationExpense;
