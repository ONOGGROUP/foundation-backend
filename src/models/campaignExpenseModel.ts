import mongoose, { Schema, type Document, type Types } from "mongoose";
import {
  EXPENSE_STATUSES,
  type ExpenseStatus,
} from "./administrationExpenseModel";

export interface ICampaignExpense extends Document {
  expenseId: string;
  programName: string;
  programType: string;
  programDescription: string;
  expenseDate: Date;
  expenseCategory: string;
  expenseDescription: string;
  amount: number;
  paymentMethod: string;
  beneficiaryName: string;
  beneficiaryType: string;
  status: ExpenseStatus;
  createdBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const campaignExpenseSchema = new Schema<ICampaignExpense>(
  {
    expenseId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    programName: {
      type: String,
      required: true,
      trim: true,
    },
    programType: {
      type: String,
      required: true,
      trim: true,
    },
    programDescription: {
      type: String,
      default: "",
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
    expenseDescription: {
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
      required: true,
      trim: true,
    },
    beneficiaryName: {
      type: String,
      default: "",
      trim: true,
    },
    beneficiaryType: {
      type: String,
      default: "Individual",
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
    collection: "campaign_expenses",
  }
);

export const CampaignExpense =
  (mongoose.models
    .CampaignExpense as mongoose.Model<ICampaignExpense> | undefined) ??
  mongoose.model<ICampaignExpense>("CampaignExpense", campaignExpenseSchema);

export default CampaignExpense;
