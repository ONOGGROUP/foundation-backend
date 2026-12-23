import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import { requirePermission } from "../../middleware/permissionMiddleware";
import { getDashboardSummary } from "../../services/dashboardService";
import { sendSuccess } from "../../utils/apiResponse";
import { asyncHandler } from "../../utils/asyncHandler";

const { ok } = statusCodes;
const router = Router();

router.get(
  "/api/dashboard/summary",
  requirePermission("dashboard.view"),
  asyncHandler(async (req: Request, res: Response) => {
    const year =
      typeof req.query.year === "string" ? req.query.year : undefined;
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;

    const summary = await getDashboardSummary({
      ...(year !== undefined ? { year } : {}),
      ...(search !== undefined ? { search } : {}),
    });

    sendSuccess(res, {
      statusCode: ok,
      message: "Dashboard summary fetched successfully",
      data: summary,
    });
  })
);

export { router as dashboardRouter };
