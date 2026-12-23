import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { env, requireEnv } from "../config/env";
import type { TokenPayload } from "../types/auth";

const isValidRoleSlug = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

export const generateToken = (
  payload: TokenPayload,
  expiresIn: SignOptions["expiresIn"] = env.JWT_EXPIRES_IN as NonNullable<
    SignOptions["expiresIn"]
  >
): string => {
  const secret = requireEnv("JWT_SECRET");

  return jwt.sign(payload, secret, { expiresIn });
};

export const verifyToken = (token: string): TokenPayload => {
  const secret = requireEnv("JWT_SECRET");
  const decoded = jwt.verify(token, secret) as JwtPayload | string;

  if (typeof decoded === "string" || typeof decoded.id !== "string") {
    throw new Error("Invalid token payload");
  }

  if (!isValidRoleSlug(decoded.role)) {
    throw new Error("Invalid token role");
  }

  return {
    id: decoded.id,
    role: decoded.role.trim().toLowerCase(),
    ...(typeof decoded.email === "string" ? { email: decoded.email } : {}),
    ...(typeof decoded.roleId === "string" || typeof decoded.roleId === "number"
      ? { roleId: decoded.roleId }
      : {}),
    ...(typeof decoded.rememberMe === "boolean"
      ? { rememberMe: decoded.rememberMe }
      : {}),
  };
};
