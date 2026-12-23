import { loginUser } from "../services/authService";
import type { LoginRequestBody } from "../types/auth";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";
import { asyncHandler } from "../utils/asyncHandler";

export const login = asyncHandler<
  Record<string, string>,
  unknown,
  LoginRequestBody
>(async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const password =
    typeof req.body?.password === "string" ? req.body.password : "";

  if (!email || !password) {
    throw new AppError("Email and password are required", 400);
  }

  const result = await loginUser(email, password);

  sendSuccess(res, {
    statusCode: 200,
    message: "Login successful",
    extra: {
      token: result.token,
      user: result.user,
    },
  });
});
