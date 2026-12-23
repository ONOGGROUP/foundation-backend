import mongoose from "mongoose";
import AdministrationExpense, {
  EXPENSE_STATUSES,
  type ExpenseStatus,
} from "../models/administrationExpenseModel";
import { User } from "../models/userModel";
import { AppError } from "../utils/appError";
import { buildSelectableYears } from "../utils/yearOptions";

export const DEFAULT_EXPENSE_CATEGORIES = [
  "Salary",
  "Office Rent",
  "Electricity Bill",
  "Travel",
  "Stationery",
  "Maintenance",
  "Software & Tools",
  "Communication",
  "Other",
] as const;

export const DEFAULT_PAYMENT_METHODS = [
  "UPI",
  "Bank Transfer",
  "Cash",
  "Cheque",
  "Online",
  "Card",
] as const;

const VALID_STATUSES = new Set<string>(EXPENSE_STATUSES);

const isValidStatus = (value: unknown): value is ExpenseStatus =>
  typeof value === "string" && VALID_STATUSES.has(value);

export interface AdministrationExpenseQuery {
  year?: string;
  category?: string;
  paymentMethod?: string;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface ExpenseRow {
  id: string;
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
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}

const generateExpenseId = async (date: Date): Promise<string> => {
  const year = date.getUTCFullYear();
  const prefix = `ADM-${year}-`;
  const latest = await AdministrationExpense.findOne({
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

export const getAdministrationExpenseReport = async (
  query: AdministrationExpenseQuery = {}
) => {
  const [expenses, users] = await Promise.all([
    AdministrationExpense.find().sort({ expenseDate: -1, createdAt: -1 }).lean(),
    User.find().select("name").lean(),
  ]);

  const userMap = new Map(users.map((u) => [u._id.toString(), u.name]));

  const yearSet = new Set<number>([new Date().getUTCFullYear()]);
  const categorySet = new Set<string>(DEFAULT_EXPENSE_CATEGORIES);
  const methodSet = new Set<string>(DEFAULT_PAYMENT_METHODS);

  const enriched: ExpenseRow[] = expenses.map((item) => {
    const dt = new Date(item.expenseDate);
    if (!Number.isNaN(dt.getTime())) yearSet.add(dt.getUTCFullYear());
    if (item.category) categorySet.add(item.category);
    if (item.paymentMethod) methodSet.add(item.paymentMethod);

    return {
      id: item._id.toString(),
      expenseId: item.expenseId,
      expenseDate: dt,
      category: item.category,
      amount: Number(item.amount || 0),
      paymentMethod: item.paymentMethod,
      vendorName: item.vendorName || "",
      contactInfo: item.contactInfo || "",
      invoiceNumber: item.invoiceNumber || "",
      description: item.description || "",
      status: item.status || "paid",
      createdByName: item.createdBy
        ? userMap.get(item.createdBy.toString()) || ""
        : "",
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  });

  // Filters
  const rawYear = query.year?.trim().toLowerCase();
  const parsedYear =
    rawYear && rawYear !== "all" ? Number.parseInt(rawYear, 10) : null;
  const categoryFilter = query.category?.trim().toLowerCase();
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

    if (categoryFilter && categoryFilter !== "all") {
      if (row.category.toLowerCase() !== categoryFilter) return false;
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
        row.category,
        row.vendorName,
        row.contactInfo,
        row.invoiceNumber,
        row.paymentMethod,
        row.description,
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
  const paidAmount = paidRows.reduce((sum, r) => sum + r.amount, 0);
  const pendingAmount = pendingRows.reduce((sum, r) => sum + r.amount, 0);

  const monthTotal = activeRows
    .filter(
      (r) =>
        r.expenseDate.getUTCFullYear() === now.getUTCFullYear() &&
        r.expenseDate.getUTCMonth() === now.getUTCMonth()
    )
    .reduce((sum, r) => sum + r.amount, 0);

  const todayIso = now.toISOString().slice(0, 10);
  const todayTotal = activeRows
    .filter((r) => r.expenseDate.toISOString().slice(0, 10) === todayIso)
    .reduce((sum, r) => sum + r.amount, 0);

  const uniqueCategories = new Set(activeRows.map((r) => r.category)).size;
  const uniqueVendors = new Set(
    activeRows.map((r) => r.vendorName.trim().toLowerCase()).filter(Boolean)
  ).size;

  return {
    availableYears: buildSelectableYears(yearSet),
    availableCategories: Array.from(categorySet).sort(),
    availablePaymentMethods: Array.from(methodSet).sort(),
    summary: {
      totalAmount,
      paidAmount,
      pendingAmount,
      monthTotal,
      todayTotal,
      totalRecords: rows.length,
      paidCount: paidRows.length,
      pendingCount: pendingRows.length,
      cancelledCount: rows.filter((r) => r.status === "cancelled").length,
      averageAmount:
        activeRows.length > 0 ? Math.round(totalAmount / activeRows.length) : 0,
      uniqueCategories,
      uniqueVendors,
    },
    rows,
  };
};

export interface CreateExpenseInput {
  expenseDate: string;
  category: string;
  amount: number | string;
  paymentMethod: string;
  vendorName?: string;
  contactInfo?: string;
  invoiceNumber?: string;
  description?: string;
  status?: string;
}

export const createAdministrationExpense = async (
  input: CreateExpenseInput,
  actorUserId?: string
) => {
  const parsedDate = new Date(input.expenseDate);
  if (!input.expenseDate || Number.isNaN(parsedDate.getTime())) {
    throw new AppError("Please provide a valid expense date", 400);
  }

  const category = input.category?.trim();
  if (!category) {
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

  const expenseId = await generateExpenseId(parsedDate);

  const created = await AdministrationExpense.create({
    expenseId,
    expenseDate: parsedDate,
    category,
    amount,
    paymentMethod,
    vendorName: input.vendorName?.trim() ?? "",
    contactInfo: input.contactInfo?.trim() ?? "",
    invoiceNumber: input.invoiceNumber?.trim() ?? "",
    description: input.description?.trim() ?? "",
    status,
    createdBy:
      actorUserId && mongoose.isValidObjectId(actorUserId)
        ? new mongoose.Types.ObjectId(actorUserId)
        : null,
  });

  return created;
};

export const updateAdministrationExpense = async (
  id: string,
  input: Partial<CreateExpenseInput>
) => {
  const expense = await AdministrationExpense.findById(id);
  if (!expense) {
    throw new AppError("Administration expense not found", 404);
  }

  if (input.expenseDate !== undefined) {
    const parsedDate = new Date(input.expenseDate);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new AppError("Please provide a valid expense date", 400);
    }
    expense.expenseDate = parsedDate;
  }

  if (typeof input.category === "string" && input.category.trim()) {
    expense.category = input.category.trim();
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

  if (typeof input.vendorName === "string") {
    expense.vendorName = input.vendorName.trim();
  }

  if (typeof input.contactInfo === "string") {
    expense.contactInfo = input.contactInfo.trim();
  }

  if (typeof input.invoiceNumber === "string") {
    expense.invoiceNumber = input.invoiceNumber.trim();
  }

  if (typeof input.description === "string") {
    expense.description = input.description.trim();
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

export const deleteAdministrationExpense = async (id: string) => {
  const expense = await AdministrationExpense.findById(id);
  if (!expense) {
    throw new AppError("Administration expense not found", 404);
  }
  await expense.deleteOne();
};
