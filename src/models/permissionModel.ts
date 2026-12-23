import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export interface IPermission {
  key: string;
  label: string;
  module: string;
  description: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type PermissionDocument = HydratedDocument<IPermission>;
export type PermissionModel = Model<IPermission>;

const permissionSchema = new Schema<IPermission, PermissionModel>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    module: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Permission: PermissionModel =
  (mongoose.models.Permission as PermissionModel | undefined) ??
  mongoose.model<IPermission, PermissionModel>("Permission", permissionSchema);

export default Permission;
