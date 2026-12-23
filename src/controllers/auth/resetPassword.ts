import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import { resetPasswordWithToken } from "../../services/authService";
import type { ResetPasswordRequestBody } from "../../types/auth";
import { sendSuccess } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import { asyncHandler } from "../../utils/asyncHandler";

const { ok, badRequest } = statusCodes;
const router = Router();

router.post(
  "/api/auth/reset-password",
  asyncHandler(
    async (
      req: Request<Record<string, string>, unknown, ResetPasswordRequestBody>,
      res: Response
    ) => {
      const token =
        typeof req.body?.token === "string" ? req.body.token.trim() : "";
      const password =
        typeof req.body?.password === "string" ? req.body.password : "";

      if (!token || !password) {
        throw new AppError(
          "Reset token and new password are required",
          badRequest
        );
      }

      await resetPasswordWithToken(token, password);

      sendSuccess(res, {
        statusCode: ok,
        message: "Password has been reset successfully. You can now sign in.",
      });
    }
  )
);

export { router as resetPasswordRouter };
