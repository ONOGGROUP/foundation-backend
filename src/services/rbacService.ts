import {
  ALL_PERMISSIONS_WILDCARD,
  DEFAULT_PERMISSIONS,
  DEFAULT_ROLE_SEEDS,
  mergePermissions,
} from "../constants/permissions";
import { Permission } from "../models/permissionModel";
import { Role, type RoleDocument } from "../models/roleModel";
import type { UserDocument } from "../models/userModel";
import type { PublicUser } from "../types/auth";

export const ensureDefaultRbacData = async (): Promise<void> => {
  // Seed default permissions idempotently
  await Promise.all(
    DEFAULT_PERMISSIONS.map((perm) =>
      Permission.updateOne(
        { key: perm.key },
        {
          $setOnInsert: {
            key: perm.key,
            label: perm.label,
            module: perm.module,
            description: perm.description ?? "",
          },
        },
        { upsert: true }
      )
    )
  );

  // Seed default system roles idempotently
  await Promise.all(
    DEFAULT_ROLE_SEEDS.map((role) =>
      Role.updateOne(
        { slug: role.slug },
        {
          $setOnInsert: {
            name: role.name,
            slug: role.slug,
            description: role.description,
            permissions: [...role.permissions],
            dashboardPath: role.dashboardPath,
            isSystem: role.isSystem,
            isActive: role.isActive,
          },
        },
        { upsert: true }
      )
    )
  );
};

export const findRoleForUser = async (
  user: Pick<UserDocument, "role" | "roleRef">
): Promise<RoleDocument | null> => {
  if (user.roleRef) {
    const byId = await Role.findById(user.roleRef);
    if (byId) return byId;
  }

  return Role.findOne({ slug: user.role.trim().toLowerCase() });
};

const getFallbackDashboardPath = (roleSlug: string): string => {
  if (roleSlug === "superadmin") return "/superadmin/dashboard";
  if (roleSlug === "user") return "/user/dashboard";
  return "/admin/dashboard";
};

export const buildPublicUserWithRole = (
  user: UserDocument,
  roleDoc: RoleDocument | null
): PublicUser => {
  const rolePermissions = roleDoc?.permissions ?? [];
  const effectivePermissions =
    user.role === "superadmin"
      ? [ALL_PERMISSIONS_WILDCARD]
      : mergePermissions(rolePermissions, user.permissions);

  const roleName =
    roleDoc?.name ??
    user.role
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");

  return user.toPublicJSON({
    roleId: roleDoc ? roleDoc._id.toString() : user.roleRef?.toString() ?? null,
    roleName,
    dashboardPath:
      roleDoc?.dashboardPath || getFallbackDashboardPath(user.role),
    permissions: effectivePermissions,
  });
};

export const resolvePublicUser = async (
  user: UserDocument
): Promise<PublicUser> => {
  const roleDoc = await findRoleForUser(user);
  return buildPublicUserWithRole(user, roleDoc);
};
