import mongoose from "mongoose";
import { normalizePermissionList } from "../constants/permissions";
import { Role } from "../models/roleModel";
import { User } from "../models/userModel";
import {
  USER_STATUSES,
  type PublicUser,
  type UserStatus,
} from "../types/auth";
import { AppError } from "../utils/appError";
import { buildPublicUserWithRole, resolvePublicUser } from "./rbacService";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_STATUSES = new Set<string>(USER_STATUSES);

const isValidStatus = (value: unknown): value is UserStatus =>
  typeof value === "string" && VALID_STATUSES.has(value);

export interface ListUsersFilters {
  search?: string;
  role?: string;
  status?: string;
}

export const listUsers = async (
  filters: ListUsersFilters = {}
): Promise<PublicUser[]> => {
  const query: Record<string, unknown> = {};

  if (filters.role && filters.role.trim()) {
    query.role = filters.role.trim().toLowerCase();
  }

  if (filters.status && isValidStatus(filters.status.trim().toLowerCase())) {
    query.status = filters.status.trim().toLowerCase();
  }

  if (filters.search && filters.search.trim()) {
    const escaped = filters.search
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    query.$or = [
      { name: regex },
      { email: regex },
      { phone: regex },
      { designation: regex },
      { departmentName: regex },
      { role: regex },
    ];
  }

  const [users, roles] = await Promise.all([
    User.find(query).select("-password").sort({ createdAt: -1 }),
    Role.find(),
  ]);

  const roleById = new Map(roles.map((r) => [r._id.toString(), r]));
  const roleBySlug = new Map(roles.map((r) => [r.slug, r]));

  return users.map((user) => {
    const roleDoc =
      (user.roleRef ? roleById.get(user.roleRef.toString()) : undefined) ??
      roleBySlug.get(user.role) ??
      null;
    return buildPublicUserWithRole(user, roleDoc);
  });
};

export const getUserById = async (id: string): Promise<PublicUser> => {
  const user = await User.findById(id).select("-password");
  if (!user) {
    throw new AppError("User not found", 404);
  }
  return resolvePublicUser(user);
};

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: string;
  permissions?: string[];
  phone?: string;
  designation?: string;
  departmentName?: string;
  status?: string;
}

export const createUser = async (
  input: CreateUserInput
): Promise<PublicUser> => {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  const roleIdentifier = input.role.trim().toLowerCase();

  if (!name) {
    throw new AppError("Full name is required", 400);
  }

  if (!email || !EMAIL_PATTERN.test(email)) {
    throw new AppError("A valid email address is required", 400);
  }

  if (!password || password.length < 6) {
    throw new AppError("Password must be at least 6 characters long", 400);
  }

  if (!roleIdentifier) {
    throw new AppError("Please select a role", 400);
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError("An account with this email already exists", 409);
  }

  const roleDoc = await Role.findOne({
    $or: [
      { slug: roleIdentifier },
      ...(input.role.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: input.role }] : []),
    ],
  });

  if (!roleDoc) {
    throw new AppError("Selected role does not exist", 400);
  }

  const status: UserStatus =
    input.status && isValidStatus(input.status) ? input.status : "active";

  const user = await User.create({
    name,
    email,
    password,
    role: roleDoc.slug,
    roleRef: roleDoc._id,
    phone: input.phone?.trim() ?? "",
    designation: input.designation?.trim() ?? "",
    departmentName: input.departmentName?.trim() ?? "",
    permissions: normalizePermissionList(input.permissions),
    status,
  });

  return buildPublicUserWithRole(user, roleDoc);
};

export interface UpdateUserInput {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
  permissions?: string[];
  phone?: string;
  designation?: string;
  departmentName?: string;
  status?: string;
}

export const updateUser = async (
  id: string,
  input: UpdateUserInput,
  actorUserId?: string
): Promise<PublicUser> => {
  const user = await User.findById(id).select("+password");
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (typeof input.name === "string" && input.name.trim()) {
    user.name = input.name.trim();
  }

  if (typeof input.email === "string" && input.email.trim()) {
    const email = input.email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      throw new AppError("Please enter a valid email address", 400);
    }
    const existing = await User.findOne({ _id: { $ne: user._id }, email });
    if (existing) {
      throw new AppError("Another account already uses this email", 409);
    }
    user.email = email;
  }

  if (typeof input.password === "string" && input.password.length > 0) {
    if (input.password.length < 6) {
      throw new AppError("Password must be at least 6 characters long", 400);
    }
    user.password = input.password;
  }

  if (typeof input.role === "string" && input.role.trim()) {
    const roleInput = input.role.trim();
    const roleDoc = await Role.findOne({
      $or: [
        { slug: roleInput.toLowerCase() },
        ...(roleInput.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: roleInput }] : []),
      ],
    });
    if (!roleDoc) {
      throw new AppError("Selected role does not exist", 400);
    }
    user.role = roleDoc.slug;
    user.roleRef = roleDoc._id;
  }

  if (Array.isArray(input.permissions)) {
    user.permissions = normalizePermissionList(input.permissions);
  }

  if (typeof input.phone === "string") {
    user.phone = input.phone.trim();
  }

  if (typeof input.designation === "string") {
    user.designation = input.designation.trim();
  }

  if (typeof input.departmentName === "string") {
    user.departmentName = input.departmentName.trim();
  }

  if (input.status !== undefined) {
    if (!isValidStatus(input.status)) {
      throw new AppError("Invalid user status", 400);
    }
    if (actorUserId === user._id.toString() && input.status !== "active") {
      throw new AppError("You cannot deactivate your own account", 400);
    }

    // Ensure pending users activated directly via status update still get a valid roleRef
    if (user.status === "pending" && input.status === "active") {
      if (!user.roleRef) {
        const fallbackRole = await Role.findOne({ slug: user.role || "user" });
        if (fallbackRole) {
          user.role = fallbackRole.slug;
          user.roleRef = fallbackRole._id;
        }
      }
      user.reviewedBy =
        actorUserId && mongoose.isValidObjectId(actorUserId)
          ? new mongoose.Types.ObjectId(actorUserId)
          : null;
      user.reviewedAt = new Date();
    }

    user.status = input.status;
  }

  await user.save();
  return resolvePublicUser(user);
};

export const updateUserStatus = async (
  id: string,
  status: string,
  actorUserId?: string
): Promise<PublicUser> => {
  return updateUser(id, { status }, actorUserId);
};

export const deleteUser = async (
  id: string,
  actorUserId?: string
): Promise<void> => {
  if (actorUserId === id) {
    throw new AppError("You cannot delete your own account", 400);
  }

  const user = await User.findById(id);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (user.role === "superadmin") {
    const superAdminCount = await User.countDocuments({ role: "superadmin" });
    if (superAdminCount <= 1) {
      throw new AppError("Cannot delete the last Super Admin account", 400);
    }
  }

  await user.deleteOne();
};

export const listPendingUsers = async (): Promise<PublicUser[]> => {
  const users = await User.find({ status: "pending" })
    .select("-password")
    .sort({ createdAt: -1 });

  return users.map((user) =>
    user.toPublicJSON({
      roleId: null,
      roleName: "Pending Assignment",
      permissions: [],
    })
  );
};

export interface ApproveUserInput {
  role: string;
  permissions?: string[];
  reviewNote?: string;
}

export const approvePendingUser = async (
  id: string,
  input: ApproveUserInput,
  reviewerId?: string
): Promise<PublicUser> => {
  const user = await User.findById(id).select("-password");
  if (!user) {
    throw new AppError("User request not found", 404);
  }

  const roleInput = input.role?.trim();
  if (!roleInput) {
    throw new AppError("Please select a role before activating the user", 400);
  }

  const roleDoc = await Role.findOne({
    $or: [
      { slug: roleInput.toLowerCase() },
      ...(roleInput.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: roleInput }] : []),
    ],
  });

  if (!roleDoc) {
    throw new AppError("Selected role does not exist", 400);
  }

  if (!roleDoc.isActive && roleDoc.slug !== "superadmin") {
    throw new AppError("Selected role is currently disabled", 400);
  }

  user.role = roleDoc.slug;
  user.roleRef = roleDoc._id;
  user.permissions = normalizePermissionList(input.permissions);
  user.status = "active";
  user.reviewNote = input.reviewNote?.trim() ?? "";
  user.reviewedBy =
    reviewerId && mongoose.isValidObjectId(reviewerId)
      ? new mongoose.Types.ObjectId(reviewerId)
      : null;
  user.reviewedAt = new Date();

  await user.save();
  return buildPublicUserWithRole(user, roleDoc);
};

export const rejectPendingUser = async (
  id: string,
  reason = "",
  reviewerId?: string
): Promise<PublicUser> => {
  const user = await User.findById(id).select("-password");
  if (!user) {
    throw new AppError("User request not found", 404);
  }

  user.status = "rejected";
  user.reviewNote = reason.trim();
  user.reviewedBy =
    reviewerId && mongoose.isValidObjectId(reviewerId)
      ? new mongoose.Types.ObjectId(reviewerId)
      : null;
  user.reviewedAt = new Date();

  await user.save();
  return user.toPublicJSON({
    roleId: null,
    roleName: "Rejected",
    permissions: [],
  });
};
