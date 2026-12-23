import mongoose, { Schema, type Document, type Types } from "mongoose";

export const PROJECT_EXPENSE_STATUSES = [
  "paid",
  "approved",
  "pending",
  "cancelled",
] as const;
export type ProjectExpenseStatus = (typeof PROJECT_EXPENSE_STATUSES)[number];

export interface IProjectExpense extends Document {
  projectExpenseId: string;
  projectId: string;
  projectName: string;
  expenseTitle: string;
  expenseDate: Date;
  expenseCategory: string;
  description: string;
  amount: number;
  paymentMethod: string;
  vendorName: string;
  status: ProjectExpenseStatus;
  createdBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const projectExpenseSchema = new Schema<IProjectExpense>(
  {
    projectExpenseId: {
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
      default: "Bank Transfer",
      trim: true,
    },
    vendorName: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: PROJECT_EXPENSE_STATUSES,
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
    collection: "project_expenses",
  }
);

export const ProjectExpense =
  (mongoose.models
    .ProjectExpense as mongoose.Model<IProjectExpense> | undefined) ??
  mongoose.model<IProjectExpense>("ProjectExpense", projectExpenseSchema);

export default ProjectExpense;
