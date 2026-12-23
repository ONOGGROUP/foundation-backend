
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/userModel");

const createSuperAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const name = process.env.SUPERADMIN_NAME;
    const email = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.SUPERADMIN_PASSWORD;

    if (!name || !email || !password || password.length < 12) {
      throw new Error("Name, email and password of at least 12 characters required");
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      console.log("SuperAdmin already exists");
      return;
    }

    await User.create({
      name,
      email,
      password, // Model hook automatically hashes it
      role: "superadmin",
      status: "active",
      permissions: ["*"]
    });

    console.log("SuperAdmin Created Successfully");

  } catch (error) {
    console.error("Seeder Error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createSuperAdmin();
