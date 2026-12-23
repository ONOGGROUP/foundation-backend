import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import { requestPasswordReset } from "../../services/authService";
import type { ForgotPasswordRequestBody } from "../../types/auth";
import { sendSuccess } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import { asyncHandler } from "../../utils/asyncHandler";

const { ok, badRequest } = statusCodes;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const router = Router();

router.post(
  "/api/auth/forgot-password",
  asyncHandler(
    async (
      req: Request<Record<string, string>, unknown, ForgotPasswordRequestBody>,
      res: Response
    ) => {
      const email =
        typeof req.body?.email === "string" ? req.body.email.trim() : "";

      if (!email || !EMAIL_PATTERN.test(email)) {
        throw new AppError("Please provide a valid email address", badRequest);
      }

      const result = await requestPasswordReset(email);

      sendSuccess(res, {
        statusCode: ok,
        message:
          "If an active account exists with that email, a password reset link has been generated.",
        data: result,
      });
    }
  )
);

export { router as forgotPasswordRouter };
