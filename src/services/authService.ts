import crypto from "node:crypto";
import type { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { User } from "../models/userModel";
import type { LoginResult } from "../types/auth";
import { AppError } from "../utils/appError";
import { generateToken } from "../utils/generateToken";
import { findRoleForUser, buildPublicUserWithRole } from "./rbacService";

const hashResetToken = (rawToken: string): string =>
  crypto.createHash("sha256").update(rawToken).digest("hex");

export const loginUser = async (
  rawEmail: string,
  password: string,
  rememberMe = false
): Promise<LoginResult> => {
  const email = rawEmail.trim().toLowerCase();

  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  if (user.status === "pending") {
    throw new AppError(
      "Your account is pending Super Admin approval. You will be able to sign in once it is activated.",
      403
    );
  }

  if (user.status === "rejected") {
    throw new AppError(
      "Your account request was declined. Please contact an administrator.",
      403
    );
  }

  if (user.status !== "active") {
    throw new AppError("Your account is inactive or blocked", 403);
  }

  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const roleDoc = await findRoleForUser(user);
  if (roleDoc && !roleDoc.isActive && user.role !== "superadmin") {
    throw new AppError("Your assigned role is currently disabled", 403);
  }

  const publicUser = buildPublicUserWithRole(user, roleDoc);
  const expiresIn = rememberMe ? env.JWT_REMEMBER_EXPIRES_IN : env.JWT_EXPIRES_IN;

  const token = generateToken(
    {
      id: user._id.toString(),
      role: publicUser.role,
      email: publicUser.email,
      ...(publicUser.roleId ? { roleId: publicUser.roleId } : {}),
      rememberMe,
    },
    expiresIn as NonNullable<SignOptions["expiresIn"]>
  );

  user.lastLogin = new Date();
  await user.save();

  return {
    token,
    expiresIn,
    rememberMe,
    user: {
      ...publicUser,
      lastLogin: user.lastLogin,
    },
  };
};

export interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
  designation?: string;
  departmentName?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const registerPendingUser = async (
  input: RegisterUserInput
): Promise<{ id: string; name: string; email: string; status: string }> => {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!name) {
    throw new AppError("Full name is required", 400);
  }

  if (!email || !EMAIL_PATTERN.test(email)) {
    throw new AppError("Please enter a valid email address", 400);
  }

  if (!password || password.length < 6) {
    throw new AppError("Password must be at least 6 characters long", 400);
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    if (existingUser.status === "pending") {
      throw new AppError(
        "A registration request with this email is already pending approval.",
        409
      );
    }
    throw new AppError("An account with this email already exists.", 409);
  }

  // Self-registered accounts always start as pending with no role privileges
  const user = await User.create({
    name,
    email,
    password,
    role: "user",
    roleRef: null,
    permissions: [],
    phone: input.phone?.trim() ?? "",
    designation: input.designation?.trim() ?? "",
    departmentName: input.departmentName?.trim() ?? "",
    status: "pending",
  });

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    status: user.status,
  };
};

export interface ForgotPasswordResult {
  resetUrl?: string;
  resetToken?: string;
  expiresInMinutes: number;
}

export const requestPasswordReset = async (
  rawEmail: string
): Promise<ForgotPasswordResult> => {
  const email = rawEmail.trim().toLowerCase();
  const expiresInMinutes = env.RESET_TOKEN_EXPIRES_MINUTES;

  const user = await User.findOne({ email }).select(
    "+resetPasswordToken +resetPasswordExpires"
  );

  // Return silently if user doesn't exist to prevent email enumeration
  if (!user || user.status !== "active") {
    return { expiresInMinutes };
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = expiresAt;
  await user.save();

  const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${rawToken}`;

  if (!env.IS_PRODUCTION) {
    console.log(`[Password Reset] ${user.email} -> ${resetUrl}`);
    return {
      resetUrl,
      resetToken: rawToken,
      expiresInMinutes,
    };
  }

  return { expiresInMinutes };
};

export const resetPasswordWithToken = async (
  rawToken: string,
  newPassword: string
): Promise<void> => {
  const token = rawToken.trim();
  if (!token) {
    throw new AppError("Reset token is required", 400);
  }

  if (newPassword.length < 6) {
    throw new AppError("Password must be at least 6 characters long", 400);
  }

  const hashedToken = hashResetToken(token);

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select("+password +resetPasswordToken +resetPasswordExpires");

  if (!user) {
    throw new AppError("Invalid or expired password reset token", 400);
  }

  user.password = newPassword;
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await user.save();
};

export const changeUserPassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> => {
  if (!currentPassword || !newPassword) {
    throw new AppError("Current password and new password are required", 400);
  }

  if (newPassword.length < 6) {
    throw new AppError("New password must be at least 6 characters long", 400);
  }

  const user = await User.findById(userId).select("+password");
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError("Current password is incorrect", 400);
  }

  user.password = newPassword;
  await user.save();
};
