import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import { requireAnyPermission } from "../../middleware/permissionMiddleware";
import { getDonationReport } from "../../services/reportService";
import { sendSuccess } from "../../utils/apiResponse";
import { asyncHandler } from "../../utils/asyncHandler";

const { ok } = statusCodes;
const router = Router();

router.get(
  "/api/reports/donations",
  requireAnyPermission("reports.view", "donations.view"),
  asyncHandler(async (req: Request, res: Response) => {
    const year =
      typeof req.query.year === "string" ? req.query.year : undefined;
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;
    const method =
      typeof req.query.method === "string" ? req.query.method : undefined;
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;
    const startDate =
      typeof req.query.startDate === "string" ? req.query.startDate : undefined;
    const endDate =
      typeof req.query.endDate === "string" ? req.query.endDate : undefined;

    const report = await getDonationReport({
      ...(year !== undefined ? { year } : {}),
      ...(status !== undefined ? { status } : {}),
      ...(method !== undefined ? { method } : {}),
      ...(search !== undefined ? { search } : {}),
      ...(startDate !== undefined ? { startDate } : {}),
      ...(endDate !== undefined ? { endDate } : {}),
    });

    sendSuccess(res, {
      statusCode: ok,
      message: "Donation report fetched successfully",
      data: report,
    });
  })
);

export { router as reportsRouter };
