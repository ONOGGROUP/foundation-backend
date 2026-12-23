import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";
import type { PublicRole } from "../types/auth";

export interface IRole {
  name: string;
  slug: string;
  description: string;
  permissions: string[];
  dashboardPath: string;
  isSystem: boolean;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IRoleMethods {
  toPublicJSON(userCount?: number): PublicRole;
}

export type RoleDocument = HydratedDocument<IRole, IRoleMethods>;
export type RoleModel = Model<IRole, object, IRoleMethods>;

const roleSchema = new Schema<IRole, RoleModel, IRoleMethods>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    permissions: {
      type: [String],
      default: [],
    },
    dashboardPath: {
      type: String,
      default: "/admin/dashboard",
      trim: true,
    },
    isSystem: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

roleSchema.method(
  "toPublicJSON",
  function toPublicJSON(userCount?: number): PublicRole {
    return {
      id: this._id.toString(),
      name: this.name,
      slug: this.slug,
      description: this.description,
      permissions: this.permissions,
      dashboardPath: this.dashboardPath,
      isSystem: this.isSystem,
      isActive: this.isActive,
      ...(userCount !== undefined ? { userCount } : {}),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
);

export const Role: RoleModel =
  (mongoose.models.Role as RoleModel | undefined) ??
  mongoose.model<IRole, RoleModel>("Role", roleSchema);

export default Role;
