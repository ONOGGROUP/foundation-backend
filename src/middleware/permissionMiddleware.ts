import type { RequestHandler } from "express";
import { hasPermission } from "../constants/permissions";
import { sendError } from "../utils/apiResponse";

/**
 * Requires ALL provided permissions (or wildcard `*`).
 */
export const requirePermission = (
  ...requiredPermissions: string[]
): RequestHandler => {
  return (req, res, next) => {
    if (!req.currentUser || !req.user) {
      sendError(res, 401, "Authentication token required or invalid");
      return;
    }

    const userPermissions = req.currentUser.permissions;
    const allowed = requiredPermissions.every((permission) =>
      hasPermission(userPermissions, permission)
    );

    if (!allowed) {
      sendError(
        res,
        403,
        "You do not have permission to perform this action"
      );
      return;
    }

    next();
  };
};

/**
 * Requires AT LEAST ONE of the provided permissions (or wildcard `*`).
 */
export const requireAnyPermission = (
  ...requiredPermissions: string[]
): RequestHandler => {
  return (req, res, next) => {
    if (!req.currentUser || !req.user) {
      sendError(res, 401, "Authentication token required or invalid");
      return;
    }

    const userPermissions = req.currentUser.permissions;
    const allowed = requiredPermissions.some((permission) =>
      hasPermission(userPermissions, permission)
    );

    if (!allowed) {
      sendError(
        res,
        403,
        "You do not have permission to perform this action"
      );
      return;
    }

    next();
  };
};
