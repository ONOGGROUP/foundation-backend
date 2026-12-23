import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import { requirePermission } from "../../middleware/permissionMiddleware";
import { findDonors } from "../../services/donorService";
import { sendSuccess } from "../../utils/apiResponse";
import { asyncHandler } from "../../utils/asyncHandler";

interface DonorSearchBody {
  search?: unknown;
}

const { ok } = statusCodes;
const router = Router();

router.post(
  "/api/donors/search",
  requirePermission("donations.view"),
  asyncHandler(
    async (
      req: Request<Record<string, string>, unknown, DonorSearchBody>,
      res: Response
    ) => {
      const donors = await findDonors(req.body?.search);

      sendSuccess(res, {
        statusCode: ok,
        message: "Donors fetched successfully",
        data: donors,
        extra: { count: donors.length },
      });
    }
  )
);

export { router as searchDonorsRouter };
