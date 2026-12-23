import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import {
  requireAnyPermission,
  requirePermission,
} from "../../middleware/permissionMiddleware";
import {
  createBeneficiaryExpense,
  createExpenseCategory,
  createProjectExpense,
  deleteBeneficiaryExpense,
  deleteExpenseCategory,
  deleteProjectExpense,
  getBeneficiaryExpenseReport,
  getProjectExpenseReport,
  listExpenseCategories,
  updateBeneficiaryExpense,
  updateExpenseCategory,
  updateProjectExpense,
} from "../../services/projectBeneficiaryExpenseService";
import { sendSuccess } from "../../utils/apiResponse";
import { asyncHandler } from "../../utils/asyncHandler";

const { ok, created } = statusCodes;
const router = Router();

const pickQuery = (req: Request) => ({
  ...(typeof req.query.year === "string" ? { year: req.query.year } : {}),
  ...(typeof req.query.category === "string"
    ? { category: req.query.category }
    : {}),
  ...(typeof req.query.paymentMethod === "string"
    ? { paymentMethod: req.query.paymentMethod }
    : {}),
  ...(typeof req.query.status === "string" ? { status: req.query.status } : {}),
  ...(typeof req.query.search === "string" ? { search: req.query.search } : {}),
  ...(typeof req.query.startDate === "string"
    ? { startDate: req.query.startDate }
    : {}),
  ...(typeof req.query.endDate === "string"
    ? { endDate: req.query.endDate }
    : {}),
});

// ================= PROJECT EXPENSES =================

const handleProjectReport = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await getProjectExpenseReport(pickQuery(req));
    sendSuccess(res, {
      statusCode: ok,
      message: "Project expense report fetched successfully",
      data,
    });
  }
);

router.get(
  "/api/expenses/project/report",
  requireAnyPermission("reports.view", "expenses.view"),
  handleProjectReport
);
router.get(
  "/api/expenses/project",
  requireAnyPermission("expenses.view", "reports.view"),
  handleProjectReport
);

router.post(
  "/api/expenses/project",
  requirePermission("expenses.create"),
  asyncHandler(async (req: Request, res: Response) => {
    const expense = await createProjectExpense(req.body ?? {}, req.user?.id);
    sendSuccess(res, {
      statusCode: created,
      message: "Project expense added successfully",
      data: expense,
    });
  })
);

router.patch(
  "/api/expenses/project/:id",
  requirePermission("expenses.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    const expense = await updateProjectExpense(
      String(req.params.id),
      req.body ?? {}
    );
    sendSuccess(res, {
      statusCode: ok,
      message: "Project expense updated successfully",
      data: expense,
    });
  })
);

router.delete(
  "/api/expenses/project/:id",
  requirePermission("expenses.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    await deleteProjectExpense(String(req.params.id));
    sendSuccess(res, {
      statusCode: ok,
      message: "Project expense deleted successfully",
    });
  })
);

// ================= BENEFICIARY EXPENSES =================

const handleBeneficiaryReport = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await getBeneficiaryExpenseReport(pickQuery(req));
    sendSuccess(res, {
      statusCode: ok,
      message: "Beneficiary expense report fetched successfully",
      data,
    });
  }
);

router.get(
  "/api/expenses/beneficiary/report",
  requireAnyPermission("reports.view", "expenses.view"),
  handleBeneficiaryReport
);
router.get(
  "/api/expenses/beneficiary",
  requireAnyPermission("expenses.view", "reports.view"),
  handleBeneficiaryReport
);

router.post(
  "/api/expenses/beneficiary",
  requirePermission("expenses.create"),
  asyncHandler(async (req: Request, res: Response) => {
    const expense = await createBeneficiaryExpense(
      req.body ?? {},
      req.user?.id
    );
    sendSuccess(res, {
      statusCode: created,
      message: "Beneficiary expense added successfully",
      data: expense,
    });
  })
);

router.patch(
  "/api/expenses/beneficiary/:id",
  requirePermission("expenses.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    const expense = await updateBeneficiaryExpense(
      String(req.params.id),
      req.body ?? {}
    );
    sendSuccess(res, {
      statusCode: ok,
      message: "Beneficiary expense updated successfully",
      data: expense,
    });
  })
);

router.delete(
  "/api/expenses/beneficiary/:id",
  requirePermission("expenses.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    await deleteBeneficiaryExpense(String(req.params.id));
    sendSuccess(res, {
      statusCode: ok,
      message: "Beneficiary expense deleted successfully",
    });
  })
);

// ================= EXPENSE CATEGORIES =================

router.get(
  "/api/expenses/categories",
  requireAnyPermission("expenses.view", "expenses.create", "reports.view"),
  asyncHandler(async (_req: Request, res: Response) => {
    const categories = await listExpenseCategories();
    sendSuccess(res, {
      statusCode: ok,
      message: "Expense categories fetched successfully",
      data: categories,
    });
  })
);

router.post(
  "/api/expenses/categories",
  requireAnyPermission("expenses.create", "expenses.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    const category = await createExpenseCategory(req.body ?? {}, req.user?.id);
    sendSuccess(res, {
      statusCode: created,
      message: "Expense category created successfully",
      data: category,
    });
  })
);

router.patch(
  "/api/expenses/categories/:id",
  requirePermission("expenses.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    const category = await updateExpenseCategory(
      String(req.params.id),
      req.body ?? {}
    );
    sendSuccess(res, {
      statusCode: ok,
      message: "Expense category updated successfully",
      data: category,
    });
  })
);

router.delete(
  "/api/expenses/categories/:id",
  requirePermission("expenses.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    await deleteExpenseCategory(String(req.params.id));
    sendSuccess(res, {
      statusCode: ok,
      message: "Expense category deleted successfully",
    });
  })
);

export { router as extraExpensesRouter };
