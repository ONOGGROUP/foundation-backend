import { connectDB, disconnectDB } from "../config/db";
import { env } from "../config/env";
import { User } from "../models/userModel";

const MIN_PASSWORD_LENGTH = 12;

export const createSuperAdmin = async (): Promise<void> => {
  try {
    await connectDB();

    const {
      SUPERADMIN_NAME: name,
      SUPERADMIN_EMAIL: email,
      SUPERADMIN_PASSWORD: password,
    } = env;

    if (!name || !email || !password) {
      throw new Error("SuperAdmin details missing in .env");
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(
        `SUPERADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters long`
      );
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
      permissions: ["*"],
    });

    console.log("SuperAdmin created successfully");
    console.log("Email:", email);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Seeder error:", message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

if (require.main === module) {
  void createSuperAdmin();
}
