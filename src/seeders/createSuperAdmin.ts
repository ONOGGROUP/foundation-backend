import "dotenv/config";
import mongoose from "mongoose";
import { DB_NAME, MONGO_URI } from "../config/envConfig";
import User from "../models/userModel";

async function createSuperAdmin(): Promise<void> {
    try {
        if (!MONGO_URI || !DB_NAME) {
            throw new Error("MONGO_URI and DB_NAME must be configured");
        }

        await mongoose.connect(MONGO_URI, { dbName: DB_NAME });
        console.log("MongoDB Connected Successfully");

        const email = process.env.SUPERADMIN_EMAIL
            ?.trim()
            .toLowerCase();

        const name = process.env.SUPERADMIN_NAME;
        const password = process.env.SUPERADMIN_PASSWORD;

        if (!email || !name || !password) {
            throw new Error("SuperAdmin details missing in .env");
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            console.log("SuperAdmin already exists:", email);
            return;
        }

        await User.create({
            name,
            email,
            password,
            role: "superadmin",
            status: "active",
            permissions: ["*"]
        });

        console.log("SuperAdmin Created Successfully");
        console.log("Email:", email);
    } catch (error) {
        console.error("Seeder Error:", error instanceof Error ? error.message : error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

void createSuperAdmin();
