import type { RequestHandler } from "express";
import { User } from "../models/userModel";
import { resolvePublicUser } from "../services/rbacService";
import { sendError } from "../utils/apiResponse";
import { verifyToken } from "../utils/generateToken";

const BEARER_PREFIX = "Bearer ";

/**
 * Extracts and verifies the Bearer JWT if present, loads the live user and
 * resolved dynamic role/permissions from MongoDB, and attaches `req.currentUser`
 * and `req.user`.
 */
export const currentUser: RequestHandler = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith(BEARER_PREFIX)) {
    next();
    return;
  }

  const token = authHeader.slice(BEARER_PREFIX.length).trim();

  if (!token) {
    next();
    return;
  }

  try {
    const payload = verifyToken(token);
    const user = await User.findById(payload.id).select("-password");

    if (!user) {
      next();
      return;
    }

    if (user.status !== "active") {
      sendError(res, 403, "Your account is inactive or blocked");
      return;
    }

    const publicUser = await resolvePublicUser(user);

    req.currentUser = publicUser;
    req.user = {
      id: user._id.toString(),
      role: publicUser.role,
      email: publicUser.email,
      ...(publicUser.roleId ? { roleId: publicUser.roleId } : {}),
      ...(payload.rememberMe !== undefined
        ? { rememberMe: payload.rememberMe }
        : {}),
    };

    next();
  } catch {
    next();
  }
};

/**
 * Rejects the request with 401 when no authenticated user is attached.
 */
export const requireAuth: RequestHandler = (req, res, next) => {
  if (!req.currentUser || !req.user) {
    sendError(res, 401, "Authentication token required or invalid");
    return;
  }

  next();
};

export const authMiddleware: RequestHandler[] = [currentUser, requireAuth];

export default authMiddleware;
