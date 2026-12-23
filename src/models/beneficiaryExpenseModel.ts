import mongoose, { Schema, type Document, type Types } from "mongoose";
import {
  PROJECT_EXPENSE_STATUSES,
  type ProjectExpenseStatus,
} from "./projectExpenseModel";

export interface IBeneficiaryExpense extends Document {
  expenseId: string;
  projectId: string;
  projectName: string;
  productName: string;
  beneficiaryId: string;
  beneficiaryName: string;
  expenseTitle: string;
  expenseDate: Date;
  expenseCategory: string;
  description: string;
  amount: number;
  paymentMethod: string;
  status: ProjectExpenseStatus;
  createdBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const beneficiaryExpenseSchema = new Schema<IBeneficiaryExpense>(
  {
    expenseId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    projectId: {
      type: String,
      default: "",
      trim: true,
    },
    projectName: {
      type: String,
      default: "",
      trim: true,
    },
    productName: {
      type: String,
      default: "",
      trim: true,
    },
    beneficiaryId: {
      type: String,
      default: "",
      trim: true,
    },
    beneficiaryName: {
      type: String,
      required: true,
      trim: true,
    },
    expenseTitle: {
      type: String,
      required: true,
      trim: true,
    },
    expenseDate: {
      type: Date,
      required: true,
    },
    expenseCategory: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    paymentMethod: {
      type: String,
      default: "UPI",
      trim: true,
    },
    status: {
      type: String,
      enum: PROJECT_EXPENSE_STATUSES,
      default: "approved",
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "beneficiary_expenses",
  }
);

export const BeneficiaryExpense =
  (mongoose.models
    .BeneficiaryExpense as mongoose.Model<IBeneficiaryExpense> | undefined) ??
  mongoose.model<IBeneficiaryExpense>(
    "BeneficiaryExpense",
    beneficiaryExpenseSchema
  );

export default BeneficiaryExpense;
