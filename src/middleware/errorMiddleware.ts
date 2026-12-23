import type { ErrorRequestHandler, RequestHandler } from "express";
import { env } from "../config/env";
import { sendError } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

interface ErrorWithCode extends Error {
  code?: number | string;
  keyValue?: Record<string, unknown>;
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler: ErrorRequestHandler = (
  err: ErrorWithCode,
  _req,
  res,
  _next
) => {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.message, err.details);
    return;
  }

  if (err.name === "ValidationError") {
    sendError(res, 400, "Validation failed", err.message);
    return;
  }

  if (err.name === "CastError") {
    sendError(res, 400, "Invalid resource identifier");
    return;
  }

  if (err.code === 11000) {
    const duplicateFields = err.keyValue
      ? Object.keys(err.keyValue).join(", ")
      : "field";
    sendError(res, 409, `Duplicate value for ${duplicateFields}`);
    return;
  }

  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    sendError(res, 401, "Invalid or expired token");
    return;
  }

  console.error("Unhandled Error:", err);

  sendError(
    res,
    500,
    "Internal server error",
    env.IS_PRODUCTION ? undefined : err.message
  );
};
