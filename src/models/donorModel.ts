
import mongoose, { Schema, Document } from "mongoose";

export interface IDonor extends Document {
  name: string;
  email: string;
  countryCode: string;
  countryIso: string;
  countryName: string;
  mobile: string;
  fullPhone: string;
  pan: string;
  address: string;
  updatesByEmail: boolean;
  updatesByPhoneSmsWhatsapp: boolean;
}

const donorSchema = new Schema<IDonor>(
  {
    name: {
      type: String,
      default: "",
    },
    email: {
      type: String,
      default: "",
    },
    countryCode: String,
    countryIso: String,
    countryName: String,
    mobile: String,
    fullPhone: String,
    pan: {
      type: String,
      default: "",
    },
    address: {
      type: String,
      default: "",
    },
    updatesByEmail: {
      type: Boolean,
      default: false,
    },
    updatesByPhoneSmsWhatsapp: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Donor = mongoose.model<IDonor>(
  "Donor",
  donorSchema
);

export default Donor;
