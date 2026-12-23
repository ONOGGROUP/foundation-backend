import mongoose from "mongoose";
import {
  EXPENSE_STATUSES,
  type ExpenseStatus,
} from "../models/administrationExpenseModel";
import CampaignExpense from "../models/campaignExpenseModel";
import { User } from "../models/userModel";
import { AppError } from "../utils/appError";
import { buildSelectableYears } from "../utils/yearOptions";
import { DEFAULT_PAYMENT_METHODS } from "./expenseService";

export const DEFAULT_PROGRAM_TYPES = [
  "Health",
  "Education",
  "Social Welfare",
  "Environment",
  "Rural Development",
  "Women Empowerment",
  "Other",
] as const;

export const DEFAULT_CAMPAIGN_CATEGORIES = [
  "Educational Material",
  "Medical Expense",
  "Program Expense",
  "Travel Expense",
  "Food Expense",
  "Event Arrangement",
  "Training & Workshop",
  "Other",
] as const;

const VALID_STATUSES = new Set<string>(EXPENSE_STATUSES);

const isValidStatus = (value: unknown): value is ExpenseStatus =>
  typeof value === "string" && VALID_STATUSES.has(value);

export interface CampaignExpenseQuery {
  year?: string;
  programType?: string;
  expenseCategory?: string;
  paymentMethod?: string;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

const generateCampaignExpenseId = async (date: Date): Promise<string> => {
  const year = date.getUTCFullYear();
  const prefix = `CMP-${year}-`;
  const latest = await CampaignExpense.findOne({
    expenseId: { $regex: `^${prefix}` },
  })
    .sort({ expenseId: -1 })
    .select("expenseId")
    .lean();

  let nextSeq = 1;
  if (latest?.expenseId) {
    const tail = latest.expenseId.slice(prefix.length);
    const parsed = Number.parseInt(tail, 10);
    if (Number.isFinite(parsed) && parsed >= 1) {
      nextSeq = parsed + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(4, "0")}`;
};

export const getCampaignExpenseReport = async (
  query: CampaignExpenseQuery = {}
) => {
  const [expenses, users] = await Promise.all([
    CampaignExpense.find().sort({ expenseDate: -1, createdAt: -1 }).lean(),
    User.find().select("name").lean(),
  ]);

  const userMap = new Map(users.map((u) => [u._id.toString(), u.name]));

  const yearSet = new Set<number>([new Date().getUTCFullYear()]);
  const programTypeSet = new Set<string>(DEFAULT_PROGRAM_TYPES);
  const categorySet = new Set<string>(DEFAULT_CAMPAIGN_CATEGORIES);
  const methodSet = new Set<string>(DEFAULT_PAYMENT_METHODS);

  const enriched = expenses.map((item) => {
    const dt = new Date(item.expenseDate);
    if (!Number.isNaN(dt.getTime())) yearSet.add(dt.getUTCFullYear());
    if (item.programType) programTypeSet.add(item.programType);
    if (item.expenseCategory) categorySet.add(item.expenseCategory);
    if (item.paymentMethod) methodSet.add(item.paymentMethod);

    return {
      id: item._id.toString(),
      expenseId: item.expenseId,
      programName: item.programName,
      programType: item.programType,
      programDescription: item.programDescription || "",
      expenseDate: dt,
      expenseCategory: item.expenseCategory,
      expenseDescription: item.expenseDescription || "",
      amount: Number(item.amount || 0),
      paymentMethod: item.paymentMethod,
      beneficiaryName: item.beneficiaryName || "",
      beneficiaryType: item.beneficiaryType || "Individual",
      status: item.status || "paid",
      createdByName: item.createdBy
        ? userMap.get(item.createdBy.toString()) || ""
        : "",
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  });

  const rawYear = query.year?.trim().toLowerCase();
  const parsedYear =
    rawYear && rawYear !== "all" ? Number.parseInt(rawYear, 10) : null;
  const programTypeFilter = query.programType?.trim().toLowerCase();
  const categoryFilter = query.expenseCategory?.trim().toLowerCase();
  const methodFilter = query.paymentMethod?.trim().toLowerCase();
  const statusFilter = query.status?.trim().toLowerCase();
  const search = query.search?.trim().toLowerCase() ?? "";

  const startDate = query.startDate ? new Date(query.startDate) : null;
  if (startDate && !Number.isNaN(startDate.getTime())) {
    startDate.setUTCHours(0, 0, 0, 0);
  }
  const endDate = query.endDate ? new Date(query.endDate) : null;
  if (endDate && !Number.isNaN(endDate.getTime())) {
    endDate.setUTCHours(23, 59, 59, 999);
  }

  const rows = enriched.filter((row) => {
    if (parsedYear && Number.isFinite(parsedYear)) {
      if (row.expenseDate.getUTCFullYear() !== parsedYear) return false;
    }

    if (programTypeFilter && programTypeFilter !== "all") {
      if (row.programType.toLowerCase() !== programTypeFilter) return false;
    }

    if (categoryFilter && categoryFilter !== "all") {
      if (row.expenseCategory.toLowerCase() !== categoryFilter) return false;
    }

    if (methodFilter && methodFilter !== "all") {
      if (row.paymentMethod.toLowerCase() !== methodFilter) return false;
    }

    if (statusFilter && statusFilter !== "all") {
      if (row.status.toLowerCase() !== statusFilter) return false;
    }

    if (startDate && !Number.isNaN(startDate.getTime())) {
      if (row.expenseDate < startDate) return false;
    }

    if (endDate && !Number.isNaN(endDate.getTime())) {
      if (row.expenseDate > endDate) return false;
    }

    if (search) {
      const haystack = [
        row.expenseId,
        row.programName,
        row.programType,
        row.programDescription,
        row.expenseCategory,
        row.expenseDescription,
        row.beneficiaryName,
        row.paymentMethod,
        row.status,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }

    return true;
  });

  const now = new Date();
  const activeRows = rows.filter((r) => r.status !== "cancelled");
  const paidRows = rows.filter((r) => r.status === "paid");
  const pendingRows = rows.filter((r) => r.status === "pending");

  const totalAmount = activeRows.reduce((sum, r) => sum + r.amount, 0);
  const monthTotal = activeRows
    .filter(
      (r) =>
        r.expenseDate.getUTCFullYear() === now.getUTCFullYear() &&
        r.expenseDate.getUTCMonth() === now.getUTCMonth()
    )
    .reduce((sum, r) => sum + r.amount, 0);

  const uniquePrograms = new Set(
    activeRows.map((r) => r.programName.trim().toLowerCase()).filter(Boolean)
  ).size;
  const uniqueProgramTypes = new Set(
    activeRows.map((r) => r.programType.trim().toLowerCase()).filter(Boolean)
  ).size;

  return {
    availableYears: buildSelectableYears(yearSet),
    availableProgramTypes: Array.from(programTypeSet).sort(),
    availableCategories: Array.from(categorySet).sort(),
    availablePaymentMethods: Array.from(methodSet).sort(),
    summary: {
      totalAmount,
      monthTotal,
      totalRecords: rows.length,
      paidCount: paidRows.length,
      pendingCount: pendingRows.length,
      cancelledCount: rows.filter((r) => r.status === "cancelled").length,
      averageAmount:
        activeRows.length > 0 ? Math.round(totalAmount / activeRows.length) : 0,
      uniquePrograms,
      uniqueProgramTypes,
    },
    rows,
  };
};

export interface CreateCampaignExpenseInput {
  programName: string;
  programType: string;
  programDescription?: string;
  expenseDate: string;
  expenseCategory: string;
  expenseDescription?: string;
  amount: number | string;
  paymentMethod: string;
  beneficiaryName?: string;
  beneficiaryType?: string;
  status?: string;
}

export const createCampaignExpense = async (
  input: CreateCampaignExpenseInput,
  actorUserId?: string
) => {
  const programName = input.programName?.trim();
  if (!programName) {
    throw new AppError("Program name is required", 400);
  }

  const programType = input.programType?.trim();
  if (!programType) {
    throw new AppError("Program type is required", 400);
  }

  const parsedDate = new Date(input.expenseDate);
  if (!input.expenseDate || Number.isNaN(parsedDate.getTime())) {
    throw new AppError("Please provide a valid expense date", 400);
  }

  const expenseCategory = input.expenseCategory?.trim();
  if (!expenseCategory) {
    throw new AppError("Expense category is required", 400);
  }

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError("Expense amount must be greater than 0", 400);
  }

  const paymentMethod = input.paymentMethod?.trim();
  if (!paymentMethod) {
    throw new AppError("Payment method is required", 400);
  }

  const status: ExpenseStatus = isValidStatus(input.status)
    ? input.status
    : "paid";

  const expenseId = await generateCampaignExpenseId(parsedDate);

  return CampaignExpense.create({
    expenseId,
    programName,
    programType,
    programDescription: input.programDescription?.trim() ?? "",
    expenseDate: parsedDate,
    expenseCategory,
    expenseDescription: input.expenseDescription?.trim() ?? "",
    amount,
    paymentMethod,
    beneficiaryName: input.beneficiaryName?.trim() ?? "",
    beneficiaryType: input.beneficiaryType?.trim() || "Individual",
    status,
    createdBy:
      actorUserId && mongoose.isValidObjectId(actorUserId)
        ? new mongoose.Types.ObjectId(actorUserId)
        : null,
  });
};

export const updateCampaignExpense = async (
  id: string,
  input: Partial<CreateCampaignExpenseInput>
) => {
  const expense = await CampaignExpense.findById(id);
  if (!expense) {
    throw new AppError("Campaign expense not found", 404);
  }

  if (typeof input.programName === "string" && input.programName.trim()) {
    expense.programName = input.programName.trim();
  }

  if (typeof input.programType === "string" && input.programType.trim()) {
    expense.programType = input.programType.trim();
  }

  if (typeof input.programDescription === "string") {
    expense.programDescription = input.programDescription.trim();
  }

  if (input.expenseDate !== undefined) {
    const parsedDate = new Date(input.expenseDate);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new AppError("Please provide a valid expense date", 400);
    }
    expense.expenseDate = parsedDate;
  }

  if (
    typeof input.expenseCategory === "string" &&
    input.expenseCategory.trim()
  ) {
    expense.expenseCategory = input.expenseCategory.trim();
  }

  if (typeof input.expenseDescription === "string") {
    expense.expenseDescription = input.expenseDescription.trim();
  }

  if (input.amount !== undefined) {
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new AppError("Expense amount must be greater than 0", 400);
    }
    expense.amount = amount;
  }

  if (typeof input.paymentMethod === "string" && input.paymentMethod.trim()) {
    expense.paymentMethod = input.paymentMethod.trim();
  }

  if (typeof input.beneficiaryName === "string") {
    expense.beneficiaryName = input.beneficiaryName.trim();
  }

  if (typeof input.beneficiaryType === "string") {
    expense.beneficiaryType = input.beneficiaryType.trim() || "Individual";
  }

  if (input.status !== undefined) {
    if (!isValidStatus(input.status)) {
      throw new AppError("Invalid expense status", 400);
    }
    expense.status = input.status;
  }

  await expense.save();
  return expense;
};

export const deleteCampaignExpense = async (id: string) => {
  const expense = await CampaignExpense.findById(id);
  if (!expense) {
    throw new AppError("Campaign expense not found", 404);
  }
  await expense.deleteOne();
};
