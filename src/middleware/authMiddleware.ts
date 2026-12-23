import type { RequestHandler } from "express";
import { sendError } from "../utils/apiResponse";
import { verifyToken } from "../utils/generateToken";

const BEARER_PREFIX = "Bearer ";

export const authMiddleware: RequestHandler = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith(BEARER_PREFIX)) {
    sendError(res, 401, "Authentication token required");
    return;
  }

  const token = authHeader.slice(BEARER_PREFIX.length).trim();

  if (!token) {
    sendError(res, 401, "Authentication token required");
    return;
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch {
    sendError(res, 401, "Invalid or expired token");
  }
};

export default authMiddleware;
