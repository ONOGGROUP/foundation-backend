
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/userModel");

async function createSuperAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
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
    console.error("Seeder Error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createSuperAdmin();
