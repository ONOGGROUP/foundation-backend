import mongoose, { Schema, type Document, type Types } from "mongoose";

export const CATEGORY_SCOPES = [
  "general",
  "administration",
  "campaign",
  "project",
  "beneficiary",
] as const;
export type CategoryScope = (typeof CATEGORY_SCOPES)[number];

export interface IExpenseCategory extends Document {
  name: string;
  scope: CategoryScope;
  description: string;
  isActive: boolean;
  createdBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const expenseCategorySchema = new Schema<IExpenseCategory>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    scope: {
      type: String,
      enum: CATEGORY_SCOPES,
      default: "general",
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "expense_categories",
  }
);

export const ExpenseCategory =
  (mongoose.models
    .ExpenseCategory as mongoose.Model<IExpenseCategory> | undefined) ??
  mongoose.model<IExpenseCategory>("ExpenseCategory", expenseCategorySchema);

export default ExpenseCategory;
