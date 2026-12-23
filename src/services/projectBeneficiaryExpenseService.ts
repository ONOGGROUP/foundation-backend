import mongoose from "mongoose";
import BeneficiaryExpense from "../models/beneficiaryExpenseModel";
import ExpenseCategory, {
  CATEGORY_SCOPES,
  type CategoryScope,
} from "../models/expenseCategoryModel";
import ProjectExpense, {
  PROJECT_EXPENSE_STATUSES,
  type ProjectExpenseStatus,
} from "../models/projectExpenseModel";
import { User } from "../models/userModel";
import { AppError } from "../utils/appError";
import { buildSelectableYears } from "../utils/yearOptions";
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_PAYMENT_METHODS,
} from "./expenseService";

const VALID_STATUSES = new Set<string>(PROJECT_EXPENSE_STATUSES);
const isValidStatus = (v: unknown): v is ProjectExpenseStatus =>
  typeof v === "string" && VALID_STATUSES.has(v);

const VALID_SCOPES = new Set<string>(CATEGORY_SCOPES);
const isValidScope = (v: unknown): v is CategoryScope =>
  typeof v === "string" && VALID_SCOPES.has(v);

const DEFAULT_PROJECT_CATEGORIES = [
  "Construction",
  "Equipment",
  "Salary",
  "Training",
  "Travel",
  "Medical Aid",
  "Food & Ration",
  "Educational Material",
  "Other",
] as const;

const DEFAULT_BENEFICIARY_CATEGORIES = [
  "Food & Ration",
  "Medical Aid",
  "Education Support",
  "Clothing & Shelter",
  "Financial Aid",
  "Skill Training",
  "Other",
] as const;

const generateSequentialId = async (
  model: mongoose.Model<any>,
  field: string,
  prefix: string,
  date: Date
): Promise<string> => {
  const year = date.getUTCFullYear();
  const fullPrefix = `${prefix}-${year}-`;
  const latest = await model
    .findOne({ [field]: { $regex: `^${fullPrefix}` } })
    .sort({ [field]: -1 })
    .select(field)
    .lean();

  let seq = 1;
  const val = latest ? String((latest as Record<string, unknown>)[field] ?? "") : "";
  if (val.startsWith(fullPrefix)) {
    const parsed = Number.parseInt(val.slice(fullPrefix.length), 10);
    if (Number.isFinite(parsed) && parsed >= 1) seq = parsed + 1;
  }
  return `${fullPrefix}${String(seq).padStart(4, "0")}`;
};

export interface CommonReportQuery {
  year?: string;
  category?: string;
  paymentMethod?: string;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

const applyCommonDateAndSearch = <
  T extends {
    expenseDate: Date;
    expenseCategory: string;
    paymentMethod: string;
    status: string;
  },
>(
  items: T[],
  query: CommonReportQuery,
  searchFields: (row: T) => string[]
): T[] => {
  const rawYear = query.year?.trim().toLowerCase();
  const parsedYear =
    rawYear && rawYear !== "all" ? Number.parseInt(rawYear, 10) : null;
  const category = query.category?.trim().toLowerCase();
  const method = query.paymentMethod?.trim().toLowerCase();
  const status = query.status?.trim().toLowerCase();
  const search = query.search?.trim().toLowerCase() ?? "";

  const startDate = query.startDate ? new Date(query.startDate) : null;
  if (startDate && !Number.isNaN(startDate.getTime())) {
    startDate.setUTCHours(0, 0, 0, 0);
  }
  const endDate = query.endDate ? new Date(query.endDate) : null;
  if (endDate && !Number.isNaN(endDate.getTime())) {
    endDate.setUTCHours(23, 59, 59, 999);
  }

  return items.filter((row) => {
    if (parsedYear && Number.isFinite(parsedYear)) {
      if (row.expenseDate.getUTCFullYear() !== parsedYear) return false;
    }
    if (category && category !== "all") {
      if (row.expenseCategory.toLowerCase() !== category) return false;
    }
    if (method && method !== "all") {
      if (row.paymentMethod.toLowerCase() !== method) return false;
    }
    if (status && status !== "all") {
      if (row.status.toLowerCase() !== status) return false;
    }
    if (startDate && !Number.isNaN(startDate.getTime())) {
      if (row.expenseDate < startDate) return false;
    }
    if (endDate && !Number.isNaN(endDate.getTime())) {
      if (row.expenseDate > endDate) return false;
    }
    if (search) {
      const hay = searchFields(row).join(" ").toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });
};

// ================= PROJECT EXPENSES =================

export const getProjectExpenseReport = async (query: CommonReportQuery = {}) => {
  const [expenses, users] = await Promise.all([
    ProjectExpense.find().sort({ expenseDate: -1, createdAt: -1 }).lean(),
    User.find().select("name").lean(),
  ]);
  const userMap = new Map(users.map((u) => [u._id.toString(), u.name]));

  const yearSet = new Set<number>([new Date().getUTCFullYear()]);
  const categorySet = new Set<string>(DEFAULT_PROJECT_CATEGORIES);
  const methodSet = new Set<string>(DEFAULT_PAYMENT_METHODS);

  const enriched = expenses.map((item) => {
    const dt = new Date(item.expenseDate);
    if (!Number.isNaN(dt.getTime())) yearSet.add(dt.getUTCFullYear());
    if (item.expenseCategory) categorySet.add(item.expenseCategory);
    if (item.paymentMethod) methodSet.add(item.paymentMethod);

    return {
      id: item._id.toString(),
      projectExpenseId: item.projectExpenseId,
      projectId: item.projectId || "",
      projectName: item.projectName || "",
      expenseTitle: item.expenseTitle,
      expenseDate: dt,
      expenseCategory: item.expenseCategory,
      description: item.description || "",
      amount: Number(item.amount || 0),
      paymentMethod: item.paymentMethod || "Bank Transfer",
      vendorName: item.vendorName || "",
      status: item.status || "paid",
      createdByName: item.createdBy
        ? userMap.get(item.createdBy.toString()) || ""
        : "",
      createdAt: item.createdAt,
    };
  });

  const rows = applyCommonDateAndSearch(enriched, query, (r) => [
    r.projectExpenseId,
    r.projectId,
    r.projectName,
    r.expenseTitle,
    r.expenseCategory,
    r.vendorName,
    r.description,
    r.paymentMethod,
    r.status,
  ]);

  const activeRows = rows.filter((r) => r.status !== "cancelled");
  const totalAmount = activeRows.reduce((sum, r) => sum + r.amount, 0);
  const now = new Date();
  const monthTotal = activeRows
    .filter(
      (r) =>
        r.expenseDate.getUTCFullYear() === now.getUTCFullYear() &&
        r.expenseDate.getUTCMonth() === now.getUTCMonth()
    )
    .reduce((sum, r) => sum + r.amount, 0);

  return {
    availableYears: buildSelectableYears(yearSet),
    availableCategories: Array.from(categorySet).sort(),
    availablePaymentMethods: Array.from(methodSet).sort(),
    summary: {
      totalAmount,
      monthTotal,
      totalRecords: rows.length,
      paidCount: rows.filter((r) => r.status === "paid" || r.status === "approved").length,
      pendingCount: rows.filter((r) => r.status === "pending").length,
      averageAmount:
        activeRows.length > 0 ? Math.round(totalAmount / activeRows.length) : 0,
      uniqueProjects: new Set(
        activeRows
          .map((r) => (r.projectId || r.projectName).trim().toLowerCase())
          .filter(Boolean)
      ).size,
    },
    rows,
  };
};

export interface CreateProjectExpenseInput {
  projectId?: string;
  projectName?: string;
  expenseTitle: string;
  expenseDate: string;
  expenseCategory: string;
  description?: string;
  amount: number | string;
  paymentMethod?: string;
  vendorName?: string;
  status?: string;
}

export const createProjectExpense = async (
  input: CreateProjectExpenseInput,
  actorUserId?: string
) => {
  const expenseTitle = input.expenseTitle?.trim();
  if (!expenseTitle) throw new AppError("Expense title is required", 400);

  const parsedDate = new Date(input.expenseDate);
  if (!input.expenseDate || Number.isNaN(parsedDate.getTime())) {
    throw new AppError("Valid expense date is required", 400);
  }

  const expenseCategory = input.expenseCategory?.trim();
  if (!expenseCategory) throw new AppError("Expense category is required", 400);

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError("Amount must be greater than 0", 400);
  }

  const projectExpenseId = await generateSequentialId(
    ProjectExpense,
    "projectExpenseId",
    "PRJ-EXP",
    parsedDate
  );

  return ProjectExpense.create({
    projectExpenseId,
    projectId: input.projectId?.trim() ?? "",
    projectName: input.projectName?.trim() ?? "",
    expenseTitle,
    expenseDate: parsedDate,
    expenseCategory,
    description: input.description?.trim() ?? "",
    amount,
    paymentMethod: input.paymentMethod?.trim() || "Bank Transfer",
    vendorName: input.vendorName?.trim() ?? "",
    status: isValidStatus(input.status) ? input.status : "paid",
    createdBy:
      actorUserId && mongoose.isValidObjectId(actorUserId)
        ? new mongoose.Types.ObjectId(actorUserId)
        : null,
  });
};

export const updateProjectExpense = async (
  id: string,
  input: Partial<CreateProjectExpenseInput>
) => {
  const expense = await ProjectExpense.findById(id);
  if (!expense) throw new AppError("Project expense not found", 404);

  if (typeof input.projectId === "string") expense.projectId = input.projectId.trim();
  if (typeof input.projectName === "string")
    expense.projectName = input.projectName.trim();
  if (typeof input.expenseTitle === "string" && input.expenseTitle.trim())
    expense.expenseTitle = input.expenseTitle.trim();
  if (input.expenseDate !== undefined) {
    const dt = new Date(input.expenseDate);
    if (Number.isNaN(dt.getTime())) throw new AppError("Invalid expense date", 400);
    expense.expenseDate = dt;
  }
  if (typeof input.expenseCategory === "string" && input.expenseCategory.trim())
    expense.expenseCategory = input.expenseCategory.trim();
  if (typeof input.description === "string")
    expense.description = input.description.trim();
  if (input.amount !== undefined) {
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount <= 0)
      throw new AppError("Amount must be greater than 0", 400);
    expense.amount = amount;
  }
  if (typeof input.paymentMethod === "string" && input.paymentMethod.trim())
    expense.paymentMethod = input.paymentMethod.trim();
  if (typeof input.vendorName === "string")
    expense.vendorName = input.vendorName.trim();
  if (input.status !== undefined) {
    if (!isValidStatus(input.status)) throw new AppError("Invalid status", 400);
    expense.status = input.status;
  }

  await expense.save();
  return expense;
};

export const deleteProjectExpense = async (id: string) => {
  const expense = await ProjectExpense.findById(id);
  if (!expense) throw new AppError("Project expense not found", 404);
  await expense.deleteOne();
};

// ================= BENEFICIARY EXPENSES =================

export const getBeneficiaryExpenseReport = async (
  query: CommonReportQuery = {}
) => {
  const [expenses, users] = await Promise.all([
    BeneficiaryExpense.find().sort({ expenseDate: -1, createdAt: -1 }).lean(),
    User.find().select("name").lean(),
  ]);
  const userMap = new Map(users.map((u) => [u._id.toString(), u.name]));

  const yearSet = new Set<number>([new Date().getUTCFullYear()]);
  const categorySet = new Set<string>(DEFAULT_BENEFICIARY_CATEGORIES);
  const methodSet = new Set<string>(DEFAULT_PAYMENT_METHODS);

  const enriched = expenses.map((item) => {
    const dt = new Date(item.expenseDate);
    if (!Number.isNaN(dt.getTime())) yearSet.add(dt.getUTCFullYear());
    if (item.expenseCategory) categorySet.add(item.expenseCategory);
    if (item.paymentMethod) methodSet.add(item.paymentMethod);

    return {
      id: item._id.toString(),
      expenseId: item.expenseId,
      projectId: item.projectId || "",
      projectName: item.projectName || "",
      productName: item.productName || "",
      beneficiaryId: item.beneficiaryId || "",
      beneficiaryName: item.beneficiaryName,
      expenseTitle: item.expenseTitle,
      expenseDate: dt,
      expenseCategory: item.expenseCategory,
      description: item.description || "",
      amount: Number(item.amount || 0),
      paymentMethod: item.paymentMethod || "UPI",
      status: item.status || "approved",
      createdByName: item.createdBy
        ? userMap.get(item.createdBy.toString()) || ""
        : "",
      createdAt: item.createdAt,
    };
  });

  const rows = applyCommonDateAndSearch(enriched, query, (r) => [
    r.expenseId,
    r.projectId,
    r.projectName,
    r.productName,
    r.beneficiaryId,
    r.beneficiaryName,
    r.expenseTitle,
    r.expenseCategory,
    r.description,
    r.status,
  ]);

  const activeRows = rows.filter((r) => r.status !== "cancelled");
  const totalAmount = activeRows.reduce((sum, r) => sum + r.amount, 0);
  const now = new Date();
  const monthTotal = activeRows
    .filter(
      (r) =>
        r.expenseDate.getUTCFullYear() === now.getUTCFullYear() &&
        r.expenseDate.getUTCMonth() === now.getUTCMonth()
    )
    .reduce((sum, r) => sum + r.amount, 0);

  return {
    availableYears: buildSelectableYears(yearSet),
    availableCategories: Array.from(categorySet).sort(),
    availablePaymentMethods: Array.from(methodSet).sort(),
    summary: {
      totalAmount,
      monthTotal,
      totalRecords: rows.length,
      paidCount: rows.filter(
        (r) => r.status === "paid" || r.status === "approved"
      ).length,
      pendingCount: rows.filter((r) => r.status === "pending").length,
      averageAmount:
        activeRows.length > 0 ? Math.round(totalAmount / activeRows.length) : 0,
      uniqueBeneficiaries: new Set(
        activeRows
          .map((r) => (r.beneficiaryId || r.beneficiaryName).trim().toLowerCase())
          .filter(Boolean)
      ).size,
    },
    rows,
  };
};

export interface CreateBeneficiaryExpenseInput {
  projectId?: string;
  projectName?: string;
  productName?: string;
  beneficiaryId?: string;
  beneficiaryName: string;
  expenseTitle: string;
  expenseDate: string;
  expenseCategory: string;
  description?: string;
  amount: number | string;
  paymentMethod?: string;
  status?: string;
}

export const createBeneficiaryExpense = async (
  input: CreateBeneficiaryExpenseInput,
  actorUserId?: string
) => {
  const beneficiaryName = input.beneficiaryName?.trim();
  if (!beneficiaryName) throw new AppError("Beneficiary name is required", 400);

  const expenseTitle = input.expenseTitle?.trim();
  if (!expenseTitle) throw new AppError("Expense title is required", 400);

  const parsedDate = new Date(input.expenseDate);
  if (!input.expenseDate || Number.isNaN(parsedDate.getTime())) {
    throw new AppError("Valid expense date is required", 400);
  }

  const expenseCategory = input.expenseCategory?.trim();
  if (!expenseCategory) throw new AppError("Expense category is required", 400);

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError("Amount must be greater than 0", 400);
  }

  const expenseId = await generateSequentialId(
    BeneficiaryExpense,
    "expenseId",
    "BEN-EXP",
    parsedDate
  );

  return BeneficiaryExpense.create({
    expenseId,
    projectId: input.projectId?.trim() ?? "",
    projectName: input.projectName?.trim() ?? "",
    productName: input.productName?.trim() ?? "",
    beneficiaryId: input.beneficiaryId?.trim() ?? "",
    beneficiaryName,
    expenseTitle,
    expenseDate: parsedDate,
    expenseCategory,
    description: input.description?.trim() ?? "",
    amount,
    paymentMethod: input.paymentMethod?.trim() || "UPI",
    status: isValidStatus(input.status) ? input.status : "approved",
    createdBy:
      actorUserId && mongoose.isValidObjectId(actorUserId)
        ? new mongoose.Types.ObjectId(actorUserId)
        : null,
  });
};

export const updateBeneficiaryExpense = async (
  id: string,
  input: Partial<CreateBeneficiaryExpenseInput>
) => {
  const expense = await BeneficiaryExpense.findById(id);
  if (!expense) throw new AppError("Beneficiary expense not found", 404);

  if (typeof input.projectId === "string") expense.projectId = input.projectId.trim();
  if (typeof input.projectName === "string")
    expense.projectName = input.projectName.trim();
  if (typeof input.productName === "string")
    expense.productName = input.productName.trim();
  if (typeof input.beneficiaryId === "string")
    expense.beneficiaryId = input.beneficiaryId.trim();
  if (typeof input.beneficiaryName === "string" && input.beneficiaryName.trim())
    expense.beneficiaryName = input.beneficiaryName.trim();
  if (typeof input.expenseTitle === "string" && input.expenseTitle.trim())
    expense.expenseTitle = input.expenseTitle.trim();
  if (input.expenseDate !== undefined) {
    const dt = new Date(input.expenseDate);
    if (Number.isNaN(dt.getTime())) throw new AppError("Invalid expense date", 400);
    expense.expenseDate = dt;
  }
  if (typeof input.expenseCategory === "string" && input.expenseCategory.trim())
    expense.expenseCategory = input.expenseCategory.trim();
  if (typeof input.description === "string")
    expense.description = input.description.trim();
  if (input.amount !== undefined) {
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount <= 0)
      throw new AppError("Amount must be greater than 0", 400);
    expense.amount = amount;
  }
  if (typeof input.paymentMethod === "string" && input.paymentMethod.trim())
    expense.paymentMethod = input.paymentMethod.trim();
  if (input.status !== undefined) {
    if (!isValidStatus(input.status)) throw new AppError("Invalid status", 400);
    expense.status = input.status;
  }

  await expense.save();
  return expense;
};

export const deleteBeneficiaryExpense = async (id: string) => {
  const expense = await BeneficiaryExpense.findById(id);
  if (!expense) throw new AppError("Beneficiary expense not found", 404);
  await expense.deleteOne();
};

// ================= EXPENSE CATEGORIES =================

export const listExpenseCategories = async () => {
  const count = await ExpenseCategory.countDocuments();
  if (count === 0) {
    await Promise.all(
      DEFAULT_EXPENSE_CATEGORIES.map((name) =>
        ExpenseCategory.updateOne(
          { name },
          {
            $setOnInsert: {
              name,
              scope: "administration",
              description: "",
              isActive: true,
            },
          },
          { upsert: true }
        )
      )
    );
  }

  const categories = await ExpenseCategory.find().sort({ name: 1 }).lean();
  return categories.map((c) => ({
    id: c._id.toString(),
    name: c.name,
    scope: c.scope,
    description: c.description || "",
    isActive: c.isActive,
    createdAt: c.createdAt,
  }));
};

export const createExpenseCategory = async (
  input: { name: string; scope?: string; description?: string; isActive?: boolean },
  actorUserId?: string
) => {
  const name = input.name?.trim();
  if (!name) throw new AppError("Category name is required", 400);

  const existing = await ExpenseCategory.findOne({
    name: new RegExp(`^${name}$`, "i"),
  });
  if (existing) throw new AppError(`Category "${name}" already exists`, 409);

  const created = await ExpenseCategory.create({
    name,
    scope: isValidScope(input.scope) ? input.scope : "general",
    description: input.description?.trim() ?? "",
    isActive: input.isActive !== false,
    createdBy:
      actorUserId && mongoose.isValidObjectId(actorUserId)
        ? new mongoose.Types.ObjectId(actorUserId)
        : null,
  });

  return {
    id: created._id.toString(),
    name: created.name,
    scope: created.scope,
    description: created.description,
    isActive: created.isActive,
    createdAt: created.createdAt,
  };
};

export const updateExpenseCategory = async (
  id: string,
  input: { name?: string; scope?: string; description?: string; isActive?: boolean }
) => {
  const category = await ExpenseCategory.findById(id);
  if (!category) throw new AppError("Expense category not found", 404);

  if (typeof input.name === "string" && input.name.trim()) {
    const trimmed = input.name.trim();
    const conflict = await ExpenseCategory.findOne({
      _id: { $ne: category._id },
      name: new RegExp(`^${trimmed}$`, "i"),
    });
    if (conflict) throw new AppError(`Category "${trimmed}" already exists`, 409);
    category.name = trimmed;
  }

  if (input.scope !== undefined && isValidScope(input.scope)) {
    category.scope = input.scope;
  }
  if (typeof input.description === "string") {
    category.description = input.description.trim();
  }
  if (typeof input.isActive === "boolean") {
    category.isActive = input.isActive;
  }

  await category.save();
  return {
    id: category._id.toString(),
    name: category.name,
    scope: category.scope,
    description: category.description,
    isActive: category.isActive,
    createdAt: category.createdAt,
  };
};

export const deleteExpenseCategory = async (id: string) => {
  const category = await ExpenseCategory.findById(id);
  if (!category) throw new AppError("Expense category not found", 404);
  await category.deleteOne();
};
