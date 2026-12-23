"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllDonors = void 0;
const donorModel_1 = __importDefault(require("../models/donorModel"));
const getAllDonors = async (req, res) => {
    try {
        const search = typeof req.body?.search === "string"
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
        const donors = await donorModel_1.default.find(query)
            .sort({ createdAt: -1 })
            .lean();
        res.status(200).json({
            success: true,
            message: "Donors fetched successfully",
            count: donors.length,
            data: donors,
        });
    }
    catch (error) {
        console.error("Donor Fetch Error:", error);
        const message = error instanceof Error
            ? error.message
            : "Something went wrong";
        res.status(500).json({
            success: false,
            message: "Unable to fetch donor records",
            error: message,
        });
    }
};
exports.getAllDonors = getAllDonors;
//# sourceMappingURL=donorController.js.map