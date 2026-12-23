
import type { Request, Response } from "express";
import Donor from "../models/donorModel";

interface DonorSearchBody {
  search?: string;
}

export const getAllDonors = async (
  req: Request<{}, {}, DonorSearchBody>,
  res: Response
): Promise<void> => {
  try {
    const search =
      typeof req.body?.search === "string"
        ? req.body.search.trim()
        : "";

    let query = {};

    if (search) {
      query = {
        $or: [
          { name: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
          { mobile: { $regex: search, $options: "i" } },
          { fullPhone: { $regex: search, $options: "i" } },
          { countryName: { $regex: search, $options: "i" } },
          { pan: { $regex: search, $options: "i" } },
        ],
      };
    }

    const donors = await Donor.find(query)
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      message: "Donors fetched successfully",
      count: donors.length,
      data: donors,
    });

  } catch (error: unknown) {
    console.error("Donor Fetch Error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Something went wrong";

    res.status(500).json({
      success: false,
      message: "Unable to fetch donor records",
      error: message,
    });
  }
};
