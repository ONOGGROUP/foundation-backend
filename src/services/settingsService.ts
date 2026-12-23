import mongoose from "mongoose";
import GeneralSettings from "../models/settingsModel";

const STRING_FIELDS = [
  "organizationName",
  "tagline",
  "supportEmail",
  "supportPhone",
  "website",
  "address",
  "panNumber",
  "registration80GNumber",
  "urn",
  "currency",
  "dateFormat",
  "financialYearStart",
  "receiptPrefix",
  "certificate80GPrefix",
  "footerText",
] as const;

const BOOLEAN_FIELDS = [
  "autoGenerateReceipt",
  "autoSendReceiptEmail",
  "allowSelfRegistration",
  "requireSuperAdminApproval",
  "maintenanceMode",
] as const;

export const getGeneralSettings = async () => {
  let doc = await GeneralSettings.findOne({ key: "general" });
  if (!doc) {
    doc = await GeneralSettings.create({ key: "general" });
  }
  return doc;
};

export const updateGeneralSettings = async (
  input: Record<string, unknown>,
  actorUserId?: string
) => {
  const doc = await getGeneralSettings();

  for (const field of STRING_FIELDS) {
    if (typeof input[field] === "string") {
      doc[field] = (input[field] as string).trim();
    }
  }

  for (const field of BOOLEAN_FIELDS) {
    if (typeof input[field] === "boolean") {
      doc[field] = input[field] as boolean;
    }
  }

  doc.updatedBy =
    actorUserId && mongoose.isValidObjectId(actorUserId)
      ? new mongoose.Types.ObjectId(actorUserId)
      : null;

  await doc.save();
  return doc;
};
