import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import {
  requireAnyPermission,
  requirePermission,
} from "../../middleware/permissionMiddleware";
import {
  createAdministrationExpense,
  deleteAdministrationExpense,
  getAdministrationExpenseReport,
  updateAdministrationExpense,
} from "../../services/expenseService";
import { sendSuccess } from "../../utils/apiResponse";
import { asyncHandler } from "../../utils/asyncHandler";

const { ok, created } = statusCodes;
const router = Router();

const handleGetReport = asyncHandler(async (req: Request, res: Response) => {
  const year = typeof req.query.year === "string" ? req.query.year : undefined;
  const category =
    typeof req.query.category === "string" ? req.query.category : undefined;
  const paymentMethod =
    typeof req.query.paymentMethod === "string"
      ? req.query.paymentMethod
      : undefined;
  const status =
    typeof req.query.status === "string" ? req.query.status : undefined;
  const search =
    typeof req.query.search === "string" ? req.query.search : undefined;
  const startDate =
    typeof req.query.startDate === "string" ? req.query.startDate : undefined;
  const endDate =
    typeof req.query.endDate === "string" ? req.query.endDate : undefined;

  const data = await getAdministrationExpenseReport({
    ...(year !== undefined ? { year } : {}),
    ...(category !== undefined ? { category } : {}),
    ...(paymentMethod !== undefined ? { paymentMethod } : {}),
    ...(status !== undefined ? { status } : {}),
    ...(search !== undefined ? { search } : {}),
    ...(startDate !== undefined ? { startDate } : {}),
    ...(endDate !== undefined ? { endDate } : {}),
  });

  sendSuccess(res, {
    statusCode: ok,
    message: "Administration expense report fetched successfully",
    data,
  });
});

router.get(
  "/api/expenses/administration/report",
  requireAnyPermission("reports.view", "expenses.view"),
  handleGetReport
);

router.get(
  "/api/expenses/administration",
  requireAnyPermission("expenses.view", "reports.view"),
  handleGetReport
);

router.post(
  "/api/expenses/administration",
  requirePermission("expenses.create"),
  asyncHandler(async (req: Request, res: Response) => {
    const expense = await createAdministrationExpense(
      {
        expenseDate:
          typeof req.body?.expenseDate === "string" ? req.body.expenseDate : "",
        category:
          typeof req.body?.category === "string" ? req.body.category : "",
        amount: req.body?.amount,
        paymentMethod:
          typeof req.body?.paymentMethod === "string"
            ? req.body.paymentMethod
            : "",
        ...(typeof req.body?.vendorName === "string"
          ? { vendorName: req.body.vendorName }
          : {}),
        ...(typeof req.body?.contactInfo === "string"
          ? { contactInfo: req.body.contactInfo }
          : {}),
        ...(typeof req.body?.invoiceNumber === "string"
          ? { invoiceNumber: req.body.invoiceNumber }
          : {}),
        ...(typeof req.body?.description === "string"
          ? { description: req.body.description }
          : {}),
        ...(typeof req.body?.status === "string"
          ? { status: req.body.status }
          : {}),
      },
      req.user?.id
    );

    sendSuccess(res, {
      statusCode: created,
      message: "Administration expense added successfully",
      data: expense,
    });
  })
);

router.patch(
  "/api/expenses/administration/:id",
  requirePermission("expenses.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    const expense = await updateAdministrationExpense(String(req.params.id), {
      ...(typeof req.body?.expenseDate === "string"
        ? { expenseDate: req.body.expenseDate }
        : {}),
      ...(typeof req.body?.category === "string"
        ? { category: req.body.category }
        : {}),
      ...(req.body?.amount !== undefined ? { amount: req.body.amount } : {}),
      ...(typeof req.body?.paymentMethod === "string"
        ? { paymentMethod: req.body.paymentMethod }
        : {}),
      ...(typeof req.body?.vendorName === "string"
        ? { vendorName: req.body.vendorName }
        : {}),
      ...(typeof req.body?.contactInfo === "string"
        ? { contactInfo: req.body.contactInfo }
        : {}),
      ...(typeof req.body?.invoiceNumber === "string"
        ? { invoiceNumber: req.body.invoiceNumber }
        : {}),
      ...(typeof req.body?.description === "string"
        ? { description: req.body.description }
        : {}),
      ...(typeof req.body?.status === "string"
        ? { status: req.body.status }
        : {}),
    });

    sendSuccess(res, {
      statusCode: ok,
      message: "Administration expense updated successfully",
      data: expense,
    });
  })
);

router.delete(
  "/api/expenses/administration/:id",
  requirePermission("expenses.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    await deleteAdministrationExpense(String(req.params.id));
    sendSuccess(res, {
      statusCode: ok,
      message: "Administration expense deleted successfully",
    });
  })
);

export { router as expensesRouter };
