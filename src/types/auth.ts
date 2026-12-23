export const USER_ROLES = ["superadmin", "admin", "user"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ["active", "inactive", "blocked"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export interface TokenPayload {
  id: string;
  role: UserRole;
  email?: string | undefined;
  roleId?: string | number | undefined;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string | null;
  permissions: string[];
}

export interface LoginRequestBody {
  email?: unknown;
  password?: unknown;
}

export interface LoginResult {
  token: string;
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
