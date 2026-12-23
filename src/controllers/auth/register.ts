import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import { registerPendingUser } from "../../services/authService";
import type { RegisterRequestBody } from "../../types/auth";
import { sendSuccess } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import { asyncHandler } from "../../utils/asyncHandler";

const { created, badRequest } = statusCodes;
const router = Router();

router.post(
  "/api/auth/register",
  asyncHandler(
    async (
      req: Request<Record<string, string>, unknown, RegisterRequestBody>,
      res: Response
    ) => {
      const name =
        typeof req.body?.name === "string" ? req.body.name.trim() : "";
      const email =
        typeof req.body?.email === "string" ? req.body.email.trim() : "";
      const password =
        typeof req.body?.password === "string" ? req.body.password : "";
      const phone =
        typeof req.body?.phone === "string" ? req.body.phone.trim() : undefined;
      const designation =
        typeof req.body?.designation === "string"
          ? req.body.designation.trim()
          : undefined;
      const departmentName =
        typeof req.body?.departmentName === "string"
          ? req.body.departmentName.trim()
          : undefined;

      if (!name || !email || !password) {
        throw new AppError(
          "Full name, email, and password are required",
          badRequest
        );
      }

      const user = await registerPendingUser({
        name,
        email,
        password,
        ...(phone !== undefined ? { phone } : {}),
        ...(designation !== undefined ? { designation } : {}),
        ...(departmentName !== undefined ? { departmentName } : {}),
      });

      sendSuccess(res, {
        statusCode: created,
        message:
          "Registration submitted! Your account is waiting for Super Admin verification and role assignment.",
        data: user,
      });
    }
  )
);

export { router as registerRouter };
