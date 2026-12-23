import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import { changeUserPassword } from "../../services/authService";
import { sendSuccess } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import { asyncHandler } from "../../utils/asyncHandler";

const { ok, badRequest, unauthorized } = statusCodes;
const router = Router();

router.post(
  "/api/auth/change-password",
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError("Unauthorized access", unauthorized);
    }

    const currentPassword =
      typeof req.body?.currentPassword === "string"
        ? req.body.currentPassword
        : "";
    const newPassword =
      typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (!currentPassword || !newPassword) {
      throw new AppError(
        "Current password and new password are required",
        badRequest
      );
    }

    await changeUserPassword(userId, currentPassword, newPassword);

    sendSuccess(res, {
      statusCode: ok,
      message: "Password changed successfully",
    });
  })
);

export { router as changePasswordRouter };
