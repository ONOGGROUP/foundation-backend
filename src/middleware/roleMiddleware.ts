import type { RequestHandler } from "express";
import type { UserRole } from "../types/auth";
import { sendError } from "../utils/apiResponse";

export const roleMiddleware = (...allowedRoles: UserRole[]): RequestHandler => {
  const allowedRoleSet = new Set<UserRole>(allowedRoles);

  return (req, res, next) => {
    if (!req.user) {
      sendError(res, 401, "Unauthorized access");
      return;
    }

    if (!allowedRoleSet.has(req.user.role)) {
      sendError(res, 403, "Access denied");
      return;
    }

    next();
  };
};

export default roleMiddleware;
