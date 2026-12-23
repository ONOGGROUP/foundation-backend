import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import {
  requireAnyPermission,
  requirePermission,
} from "../../middleware/permissionMiddleware";
import {
  createCampaignExpense,
  deleteCampaignExpense,
  getCampaignExpenseReport,
  updateCampaignExpense,
} from "../../services/campaignExpenseService";
import { sendSuccess } from "../../utils/apiResponse";
import { asyncHandler } from "../../utils/asyncHandler";

const { ok, created } = statusCodes;
const router = Router();

const handleGetReport = asyncHandler(async (req: Request, res: Response) => {
  const year = typeof req.query.year === "string" ? req.query.year : undefined;
  const programType =
    typeof req.query.programType === "string"
      ? req.query.programType
      : undefined;
  const expenseCategory =
    typeof req.query.expenseCategory === "string"
      ? req.query.expenseCategory
      : undefined;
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

  const data = await getCampaignExpenseReport({
    ...(year !== undefined ? { year } : {}),
    ...(programType !== undefined ? { programType } : {}),
    ...(expenseCategory !== undefined ? { expenseCategory } : {}),
    ...(paymentMethod !== undefined ? { paymentMethod } : {}),
    ...(status !== undefined ? { status } : {}),
    ...(search !== undefined ? { search } : {}),
    ...(startDate !== undefined ? { startDate } : {}),
    ...(endDate !== undefined ? { endDate } : {}),
  });

  sendSuccess(res, {
    statusCode: ok,
    message: "Campaign expense report fetched successfully",
    data,
  });
});

router.get(
  "/api/expenses/campaign/report",
  requireAnyPermission("reports.view", "expenses.view"),
  handleGetReport
);

router.get(
  "/api/expenses/campaign",
  requireAnyPermission("expenses.view", "reports.view"),
  handleGetReport
);

router.post(
  "/api/expenses/campaign",
  requirePermission("expenses.create"),
  asyncHandler(async (req: Request, res: Response) => {
    const expense = await createCampaignExpense(
      {
        programName:
          typeof req.body?.programName === "string" ? req.body.programName : "",
        programType:
          typeof req.body?.programType === "string" ? req.body.programType : "",
        ...(typeof req.body?.programDescription === "string"
          ? { programDescription: req.body.programDescription }
          : {}),
        expenseDate:
          typeof req.body?.expenseDate === "string" ? req.body.expenseDate : "",
        expenseCategory:
          typeof req.body?.expenseCategory === "string"
            ? req.body.expenseCategory
            : "",
        ...(typeof req.body?.expenseDescription === "string"
          ? { expenseDescription: req.body.expenseDescription }
          : {}),
        amount: req.body?.amount,
        paymentMethod:
          typeof req.body?.paymentMethod === "string"
            ? req.body.paymentMethod
            : "",
        ...(typeof req.body?.beneficiaryName === "string"
          ? { beneficiaryName: req.body.beneficiaryName }
          : {}),
        ...(typeof req.body?.beneficiaryType === "string"
          ? { beneficiaryType: req.body.beneficiaryType }
          : {}),
        ...(typeof req.body?.status === "string"
          ? { status: req.body.status }
          : {}),
      },
      req.user?.id
    );

    sendSuccess(res, {
      statusCode: created,
      message: "Campaign expense added successfully",
      data: expense,
    });
  })
);

router.patch(
  "/api/expenses/campaign/:id",
  requirePermission("expenses.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    const expense = await updateCampaignExpense(String(req.params.id), {
      ...(typeof req.body?.programName === "string"
        ? { programName: req.body.programName }
        : {}),
      ...(typeof req.body?.programType === "string"
        ? { programType: req.body.programType }
        : {}),
      ...(typeof req.body?.programDescription === "string"
        ? { programDescription: req.body.programDescription }
        : {}),
      ...(typeof req.body?.expenseDate === "string"
        ? { expenseDate: req.body.expenseDate }
        : {}),
      ...(typeof req.body?.expenseCategory === "string"
        ? { expenseCategory: req.body.expenseCategory }
        : {}),
      ...(typeof req.body?.expenseDescription === "string"
        ? { expenseDescription: req.body.expenseDescription }
        : {}),
      ...(req.body?.amount !== undefined ? { amount: req.body.amount } : {}),
      ...(typeof req.body?.paymentMethod === "string"
        ? { paymentMethod: req.body.paymentMethod }
        : {}),
      ...(typeof req.body?.beneficiaryName === "string"
        ? { beneficiaryName: req.body.beneficiaryName }
        : {}),
      ...(typeof req.body?.beneficiaryType === "string"
        ? { beneficiaryType: req.body.beneficiaryType }
        : {}),
      ...(typeof req.body?.status === "string"
        ? { status: req.body.status }
        : {}),
    });

    sendSuccess(res, {
      statusCode: ok,
      message: "Campaign expense updated successfully",
      data: expense,
    });
  })
);

router.delete(
  "/api/expenses/campaign/:id",
  requirePermission("expenses.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    await deleteCampaignExpense(String(req.params.id));
    sendSuccess(res, {
      statusCode: ok,
      message: "Campaign expense deleted successfully",
    });
  })
);

export { router as campaignExpensesRouter };
