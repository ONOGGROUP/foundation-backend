import Donor from "../models/donorModel";

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const findDonors = async (rawSearch?: unknown) => {
  const search = typeof rawSearch === "string" ? rawSearch.trim() : "";

  const query = search
    ? {
        $or: [
          { name: { $regex: escapeRegex(search), $options: "i" } },
          { email: { $regex: escapeRegex(search), $options: "i" } },
          { mobile: { $regex: escapeRegex(search), $options: "i" } },
          { fullPhone: { $regex: escapeRegex(search), $options: "i" } },
          { countryName: { $regex: escapeRegex(search), $options: "i" } },
          { pan: { $regex: escapeRegex(search), $options: "i" } },
        ],
      }
    : {};

  return Donor.find(query).sort({ createdAt: -1 }).lean();
};
