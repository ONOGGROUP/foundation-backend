import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import { requirePermission } from "../../middleware/permissionMiddleware";
import {
  getGeneralSettings,
  updateGeneralSettings,
} from "../../services/settingsService";
import { sendSuccess } from "../../utils/apiResponse";
import { asyncHandler } from "../../utils/asyncHandler";

const { ok } = statusCodes;
const router = Router();

router.get(
  "/api/settings/general",
  requirePermission("settings.manage"),
  asyncHandler(async (_req: Request, res: Response) => {
    const settings = await getGeneralSettings();
    sendSuccess(res, {
      statusCode: ok,
      message: "General settings fetched successfully",
      data: settings,
    });
  })
);

router.put(
  "/api/settings/general",
  requirePermission("settings.manage"),
  asyncHandler(async (req: Request, res: Response) => {
    const settings = await updateGeneralSettings(
      req.body ?? {},
      req.user?.id
    );
    sendSuccess(res, {
      statusCode: ok,
      message: "General settings saved successfully",
      data: settings,
    });
  })
);

export { router as settingsRouter };
