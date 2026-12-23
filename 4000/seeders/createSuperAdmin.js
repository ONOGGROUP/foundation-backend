"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const mongoose_1 = __importDefault(require("mongoose"));
const envConfig_1 = require("../config/envConfig");
const userModel_1 = __importDefault(require("../models/userModel"));
async function createSuperAdmin() {
    try {
        if (!envConfig_1.MONGO_URI || !envConfig_1.DB_NAME) {
            throw new Error("MONGO_URI and DB_NAME must be configured");
        }
        await mongoose_1.default.connect(envConfig_1.MONGO_URI, { dbName: envConfig_1.DB_NAME });
        console.log("MongoDB Connected Successfully");
        const email = process.env.SUPERADMIN_EMAIL
            ?.trim()
            .toLowerCase();
        const name = process.env.SUPERADMIN_NAME;
        const password = process.env.SUPERADMIN_PASSWORD;
        if (!email || !name || !password) {
            throw new Error("SuperAdmin details missing in .env");
        }
        const existingUser = await userModel_1.default.findOne({ email });
        if (existingUser) {
            console.log("SuperAdmin already exists:", email);
            return;
        }
        await userModel_1.default.create({
            name,
            email,
            password,
            role: "superadmin",
            status: "active",
            permissions: ["*"]
        });
        console.log("SuperAdmin Created Successfully");
        console.log("Email:", email);
    }
    catch (error) {
        console.error("Seeder Error:", error instanceof Error ? error.message : error);
        process.exitCode = 1;
    }
    finally {
        await mongoose_1.default.disconnect();
    }
}
void createSuperAdmin();
//# sourceMappingURL=createSuperAdmin.js.map