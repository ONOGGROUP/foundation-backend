import bcrypt from "bcryptjs";
import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from "mongoose";
import {
  USER_STATUSES,
  type PublicUser,
  type UserRole,
  type UserStatus,
} from "../types/auth";

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  roleRef: Types.ObjectId | null;
  phone: string;
  designation: string;
  department: Types.ObjectId | null;
  departmentName: string;
  permissions: string[];
  status: UserStatus;
  reviewNote: string;
  reviewedBy: Types.ObjectId | null;
  reviewedAt: Date | null;
  lastLogin: Date | null;
  resetPasswordToken: string | null;
  resetPasswordExpires: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PublicUserOverrides {
  roleId?: string | null;
  roleName?: string;
  dashboardPath?: string;
  permissions?: string[];
}

export interface IUserMethods {
  comparePassword(candidatePassword: string): Promise<boolean>;
  toPublicJSON(overrides?: PublicUserOverrides): PublicUser;
}

export type UserDocument = HydratedDocument<IUser, IUserMethods>;
export type UserModel = Model<IUser, object, IUserMethods>;

const SALT_ROUNDS = 12;

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      default: "user",
    },
    roleRef: {
      type: Schema.Types.ObjectId,
      ref: "Role",
      default: null,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    designation: {
      type: String,
      default: "",
      trim: true,
    },
    department: {
      type: Schema.Types.ObjectId,
      ref: "Department",
      default: null,
    },
    departmentName: {
      type: String,
      default: "",
      trim: true,
    },
    permissions: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: USER_STATUSES,
      default: "active",
    },
    reviewNote: {
      type: String,
      default: "",
      trim: true,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    resetPasswordToken: {
      type: String,
      default: null,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre("save", async function hashPasswordIfModified() {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.method(
  "comparePassword",
  async function comparePassword(candidatePassword: string): Promise<boolean> {
    return bcrypt.compare(candidatePassword, this.password);
  }
);

userSchema.method(
  "toPublicJSON",
  function toPublicJSON(overrides?: PublicUserOverrides): PublicUser {
    return {
      id: this._id.toString(),
      name: this.name,
      email: this.email,
      role: this.role,
      roleId:
        overrides?.roleId !== undefined
          ? overrides.roleId
          : this.roleRef
            ? this.roleRef.toString()
            : null,
      ...(overrides?.roleName ? { roleName: overrides.roleName } : {}),
      ...(overrides?.dashboardPath
        ? { dashboardPath: overrides.dashboardPath }
        : {}),
      phone: this.phone,
      designation: this.designation,
      department: this.department ? this.department.toString() : null,
      departmentName: this.departmentName,
      permissions: overrides?.permissions ?? this.permissions,
      directPermissions: this.permissions,
      status: this.status,
      reviewNote: this.reviewNote,
      reviewedBy: this.reviewedBy ? this.reviewedBy.toString() : null,
      reviewedAt: this.reviewedAt,
      lastLogin: this.lastLogin,
      createdAt: this.createdAt,
    };
  }
);

export const User: UserModel =
  (mongoose.models.User as UserModel | undefined) ??
  mongoose.model<IUser, UserModel>("User", userSchema);

export default User;
