import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IGeneralSettings extends Document {
  key: string;
  organizationName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  website: string;
  address: string;
  panNumber: string;
  registration80GNumber: string;
  urn: string;
  currency: string;
  dateFormat: string;
  financialYearStart: string;
  receiptPrefix: string;
  certificate80GPrefix: string;
  autoGenerateReceipt: boolean;
  autoSendReceiptEmail: boolean;
  allowSelfRegistration: boolean;
  requireSuperAdminApproval: boolean;
  maintenanceMode: boolean;
  footerText: string;
  updatedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const generalSettingsSchema = new Schema<IGeneralSettings>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "general",
    },
    organizationName: { type: String, default: "ONOG Foundation", trim: true },
    tagline: {
      type: String,
      default: "Empowering communities with transparency",
      trim: true,
    },
    supportEmail: { type: String, default: "", trim: true },
    supportPhone: { type: String, default: "", trim: true },
    website: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    panNumber: { type: String, default: "", trim: true },
    registration80GNumber: { type: String, default: "", trim: true },
    urn: { type: String, default: "", trim: true },
    currency: { type: String, default: "INR", trim: true },
    dateFormat: { type: String, default: "DD MMM YYYY", trim: true },
    financialYearStart: { type: String, default: "April", trim: true },
    receiptPrefix: { type: String, default: "REC", trim: true },
    certificate80GPrefix: { type: String, default: "80G", trim: true },
    autoGenerateReceipt: { type: Boolean, default: true },
    autoSendReceiptEmail: { type: Boolean, default: false },
    allowSelfRegistration: { type: Boolean, default: true },
    requireSuperAdminApproval: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },
    footerText: {
      type: String,
      default: "ONOG Foundation. All rights reserved.",
      trim: true,
    },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  {
    timestamps: true,
    collection: "settings",
  }
);

export const GeneralSettings =
  (mongoose.models
    .GeneralSettings as mongoose.Model<IGeneralSettings> | undefined) ??
  mongoose.model<IGeneralSettings>("GeneralSettings", generalSettingsSchema);

export default GeneralSettings;
