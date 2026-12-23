export interface PermissionDefinition {
  key: string;
  label: string;
  module: string;
  description?: string;
}

export const ALL_PERMISSIONS_WILDCARD = "*";

export const DEFAULT_PERMISSIONS: readonly PermissionDefinition[] = [
  // Dashboard
  {
    key: "dashboard.view",
    label: "View Dashboard",
    module: "Dashboard",
    description: "Access main dashboard overview",
  },

  // Reports
  {
    key: "reports.view",
    label: "View Reports",
    module: "Reports",
    description: "View donation, expense, and analytics reports",
  },

  // User Management
  {
    key: "users.view",
    label: "View Users",
    module: "User Management",
    description: "View list of registered users",
  },
  {
    key: "users.create",
    label: "Create Users",
    module: "User Management",
    description: "Register new users and assign roles",
  },
  {
    key: "users.edit",
    label: "Edit Users",
    module: "User Management",
    description: "Edit user profile, role, permissions, and status",
  },
  {
    key: "users.delete",
    label: "Delete Users",
    module: "User Management",
    description: "Remove user accounts",
  },

  // Roles & Permissions
  {
    key: "roles.view",
    label: "View Roles & Permissions",
    module: "Roles & Permissions",
    description: "View roles and assigned permissions",
  },
  {
    key: "roles.manage",
    label: "Manage Roles & Permissions",
    module: "Roles & Permissions",
    description: "Create, edit, delete roles and custom permissions",
  },

  // Donations
  {
    key: "donations.view",
    label: "View Donations",
    module: "Donations",
    description: "View donors, logs, causes, and subscriptions",
  },
  {
    key: "donations.create",
    label: "Create Donations",
    module: "Donations",
    description: "Record new donations and donors",
  },
  {
    key: "donations.edit",
    label: "Edit Donations",
    module: "Donations",
    description: "Update donation records and receipt settings",
  },
  {
    key: "donations.export",
    label: "Export 10BD Data",
    module: "Donations",
    description: "Export donation tax and compliance records",
  },

  // Expenses
  {
    key: "expenses.view",
    label: "View Expenses",
    module: "Expenses",
    description: "View expense records and categories",
  },
  {
    key: "expenses.create",
    label: "Create Expenses",
    module: "Expenses",
    description: "Add administration, campaign, or project expenses",
  },
  {
    key: "expenses.edit",
    label: "Edit Expenses",
    module: "Expenses",
    description: "Modify expense entries and categories",
  },

  // Settings
  {
    key: "settings.manage",
    label: "Manage Settings",
    module: "Settings",
    description: "Update general and system settings",
  },
];

export const DEFAULT_ROLE_SEEDS = [
  {
    name: "Super Admin",
    slug: "superadmin",
    description: "Complete unrestricted system access",
    permissions: [ALL_PERMISSIONS_WILDCARD],
    dashboardPath: "/superadmin/dashboard",
    isSystem: true,
    isActive: true,
  },
  {
    name: "Admin",
    slug: "admin",
    description: "Operational management access based on permissions",
    permissions: [
      "dashboard.view",
      "reports.view",
      "users.view",
      "users.create",
      "users.edit",
      "roles.view",
      "donations.view",
      "donations.create",
      "donations.edit",
      "donations.export",
      "expenses.view",
      "expenses.create",
      "expenses.edit",
      "settings.manage",
    ],
    dashboardPath: "/admin/dashboard",
    isSystem: true,
    isActive: true,
  },
  {
    name: "User",
    slug: "user",
    description: "Standard workspace user with basic access",
    permissions: ["dashboard.view"],
    dashboardPath: "/user/dashboard",
    isSystem: true,
    isActive: true,
  },
] as const;

export const normalizePermissionList = (permissions: unknown): string[] => {
  if (!Array.isArray(permissions)) return [];
  const unique = new Set<string>();
  for (const item of permissions) {
    if (typeof item === "string") {
      const normalized = item.trim().toLowerCase();
      if (normalized) unique.add(normalized);
    }
  }
  return Array.from(unique);
};

export const mergePermissions = (
  ...lists: readonly (readonly string[] | undefined)[]
): string[] => {
  const merged = new Set<string>();
  for (const list of lists) {
    if (!list) continue;
    for (const key of list) {
      const normalized = key.trim().toLowerCase();
      if (!normalized) continue;
      if (normalized === ALL_PERMISSIONS_WILDCARD) {
        return [ALL_PERMISSIONS_WILDCARD];
      }
      merged.add(normalized);
    }
  }
  return Array.from(merged);
};

export const hasPermission = (
  userPermissions: readonly string[] | undefined,
  requiredPermission: string
): boolean => {
  if (!userPermissions || userPermissions.length === 0) return false;
  if (userPermissions.includes(ALL_PERMISSIONS_WILDCARD)) return true;
  return userPermissions.includes(requiredPermission.trim().toLowerCase());
};

export const slugifyRoleName = (input: string): string =>
  input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
