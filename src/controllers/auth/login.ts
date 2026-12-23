import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import { loginUser } from "../../services/authService";
import type { LoginRequestBody } from "../../types/auth";
import { sendSuccess } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import { asyncHandler } from "../../utils/asyncHandler";

const { ok, badRequest } = statusCodes;
const router = Router();

router.post(
  "/api/auth/login",
  asyncHandler(
    async (
      req: Request<Record<string, string>, unknown, LoginRequestBody>,
      res: Response
    ) => {
      const email =
        typeof req.body?.email === "string" ? req.body.email.trim() : "";
      const password =
        typeof req.body?.password === "string" ? req.body.password : "";
      const rememberMe = req.body?.rememberMe === true;

      if (!email || !password) {
        throw new AppError("Email and password are required", badRequest);
      }

      const { token, expiresIn, user } = await loginUser(
        email,
        password,
        rememberMe
      );

      sendSuccess(res, {
        statusCode: ok,
        message: "Login successful",
        extra: { token, expiresIn, rememberMe, user },
      });
    }
  )
);

export { router as loginRouter };
