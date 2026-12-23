export const DEFAULT_USER_ROLES = ["superadmin", "admin", "user"] as const;
export type UserRole = string;

export const USER_STATUSES = [
  "active",
  "pending",
  "inactive",
  "blocked",
  "rejected",
] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export interface TokenPayload {
  id: string;
  role: UserRole;
  email?: string | undefined;
  roleId?: string | number | undefined;
  rememberMe?: boolean | undefined;
}

export interface PublicRole {
  id: string;
  name: string;
  slug: string;
  description: string;
  permissions: string[];
  dashboardPath: string;
  isSystem: boolean;
  isActive: boolean;
  userCount?: number;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleId?: string | null;
  roleName?: string;
  dashboardPath?: string;
  phone?: string;
  designation?: string;
  department: string | null;
  departmentName?: string;
  permissions: string[];
  directPermissions?: string[];
  status?: UserStatus;
  reviewNote?: string;
  reviewedBy?: string | null;
  reviewedAt?: Date | null;
  lastLogin?: Date | null;
  createdAt?: Date | undefined;
}

export interface RegisterRequestBody {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  phone?: unknown;
  designation?: unknown;
  departmentName?: unknown;
}

export interface LoginRequestBody {
  email?: unknown;
  password?: unknown;
  rememberMe?: unknown;
}

export interface ForgotPasswordRequestBody {
  email?: unknown;
}

export interface ResetPasswordRequestBody {
  token?: unknown;
  password?: unknown;
}

export interface LoginResult {
  token: string;
  expiresIn: string;
  rememberMe: boolean;
  user: PublicUser;
}

export interface ApiSuccessResponse<T = undefined> {
  success: true;
  message: string;
  data?: T | undefined;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  details?: unknown;
}
