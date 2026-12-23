import {
  ALL_PERMISSIONS_WILDCARD,
  normalizePermissionList,
  slugifyRoleName,
} from "../constants/permissions";
import { Permission, type PermissionDocument } from "../models/permissionModel";
import { Role } from "../models/roleModel";
import { User } from "../models/userModel";
import type { PublicRole } from "../types/auth";
import { AppError } from "../utils/appError";

export interface PermissionGroup {
  module: string;
  permissions: {
    id: string;
    key: string;
    label: string;
    module: string;
    description: string;
  }[];
}

export const listPermissions = async (): Promise<{
  permissions: PermissionDocument[];
  groups: PermissionGroup[];
}> => {
  const permissions = await Permission.find().sort({ module: 1, key: 1 });
  const groupMap = new Map<string, PermissionGroup>();

  for (const perm of permissions) {
    const existing = groupMap.get(perm.module);
    const entry = {
      id: perm._id.toString(),
      key: perm.key,
      label: perm.label,
      module: perm.module,
      description: perm.description,
    };

    if (existing) {
      existing.permissions.push(entry);
    } else {
      groupMap.set(perm.module, {
        module: perm.module,
        permissions: [entry],
      });
    }
  }

  return {
    permissions,
    groups: Array.from(groupMap.values()),
  };
};

export interface CreatePermissionInput {
  key: string;
  label: string;
  module: string;
  description?: string;
}

export const createPermission = async (
  input: CreatePermissionInput
): Promise<PermissionDocument> => {
  const key = input.key.trim().toLowerCase().replace(/\s+/g, ".");
  const label = input.label.trim();
  const moduleName = input.module.trim();
  const description = input.description?.trim() ?? "";

  if (!key || !label || !moduleName) {
    throw new AppError(
      "Permission key, label, and module are required",
      400
    );
  }

  if (!/^[a-z0-9._-]+$/.test(key)) {
    throw new AppError(
      "Permission key can only contain lowercase letters, numbers, dots, underscores, and hyphens",
      400
    );
  }

  const existing = await Permission.findOne({ key });
  if (existing) {
    throw new AppError(`Permission "${key}" already exists`, 409);
  }

  return Permission.create({
    key,
    label,
    module: moduleName,
    description,
  });
};

export const listRoles = async (): Promise<PublicRole[]> => {
  const [roles, counts] = await Promise.all([
    Role.find().sort({ isSystem: -1, name: 1 }),
    User.aggregate<{ _id: string; count: number }>([
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((item) => [item._id, item.count]));
  return roles.map((role) => role.toPublicJSON(countMap.get(role.slug) ?? 0));
};

export const getRoleById = async (id: string): Promise<PublicRole> => {
  const role = await Role.findById(id);
  if (!role) {
    throw new AppError("Role not found", 404);
  }

  const userCount = await User.countDocuments({ role: role.slug });
  return role.toPublicJSON(userCount);
};

export interface CreateRoleInput {
  name: string;
  slug?: string;
  description?: string;
  permissions?: string[];
  dashboardPath?: string;
  isActive?: boolean;
}

const normalizeDashboardPath = (value?: string): string => {
  if (!value || !value.trim()) return "/admin/dashboard";
  const trimmed = value.trim();
  const allowedPrefixes = ["/superadmin", "/admin", "/user"];
  if (allowedPrefixes.some((prefix) => trimmed.startsWith(prefix))) {
    return trimmed;
  }
  return "/admin/dashboard";
};

export const createRole = async (
  input: CreateRoleInput
): Promise<PublicRole> => {
  const name = input.name.trim();
  if (!name) {
    throw new AppError("Role name is required", 400);
  }

  const slug = slugifyRoleName(input.slug || name);
  if (!slug) {
    throw new AppError("A valid role identifier could not be generated", 400);
  }

  const existing = await Role.findOne({
    $or: [{ slug }, { name: new RegExp(`^${name}$`, "i") }],
  });

  if (existing) {
    throw new AppError(`Role "${name}" already exists`, 409);
  }

  const permissions = normalizePermissionList(input.permissions);
  const role = await Role.create({
    name,
    slug,
    description: input.description?.trim() ?? "",
    permissions,
    dashboardPath: normalizeDashboardPath(input.dashboardPath),
    isSystem: false,
    isActive: input.isActive !== false,
  });

  return role.toPublicJSON(0);
};

export interface UpdateRoleInput {
  name?: string;
  description?: string;
  permissions?: string[];
  dashboardPath?: string;
  isActive?: boolean;
}

export const updateRole = async (
  id: string,
  input: UpdateRoleInput
): Promise<PublicRole> => {
  const role = await Role.findById(id);
  if (!role) {
    throw new AppError("Role not found", 404);
  }

  if (typeof input.name === "string" && input.name.trim()) {
    const trimmedName = input.name.trim();
    const conflict = await Role.findOne({
      _id: { $ne: role._id },
      name: new RegExp(`^${trimmedName}$`, "i"),
    });
    if (conflict) {
      throw new AppError(`Role "${trimmedName}" already exists`, 409);
    }
    role.name = trimmedName;
  }

  if (typeof input.description === "string") {
    role.description = input.description.trim();
  }

  if (Array.isArray(input.permissions)) {
    if (role.slug === "superadmin") {
      // Superadmin always retains full access
      role.permissions = [ALL_PERMISSIONS_WILDCARD];
    } else {
      role.permissions = normalizePermissionList(input.permissions);
    }
  }

  if (typeof input.dashboardPath === "string") {
    role.dashboardPath = normalizeDashboardPath(input.dashboardPath);
  }

  if (typeof input.isActive === "boolean") {
    if (role.slug === "superadmin" && !input.isActive) {
      throw new AppError("Super Admin role cannot be disabled", 400);
    }
    role.isActive = input.isActive;
  }

  await role.save();
  const userCount = await User.countDocuments({ role: role.slug });
  return role.toPublicJSON(userCount);
};

export const deleteRole = async (id: string): Promise<void> => {
  const role = await Role.findById(id);
  if (!role) {
    throw new AppError("Role not found", 404);
  }

  if (role.isSystem) {
    throw new AppError("System roles cannot be deleted", 400);
  }

  const assignedUsers = await User.countDocuments({ role: role.slug });
  if (assignedUsers > 0) {
    throw new AppError(
      `Cannot delete role "${role.name}" while ${assignedUsers} user(s) are assigned to it`,
      409
    );
  }

  await role.deleteOne();
};
