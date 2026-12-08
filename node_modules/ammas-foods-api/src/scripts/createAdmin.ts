
import "dotenv/config";

import mongoose from "mongoose";
import connectDatabase from "../config/database.js";
import User from "../models/User.js";
import { hashPassword } from "../utils/password.js";

const createAdmin = async (): Promise<void> => {
  try {
    const name = process.env.ADMIN_NAME?.trim();
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const phone = process.env.ADMIN_PHONE?.trim();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !phone || !password) {
      throw new Error(
        "Set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE and ADMIN_PASSWORD before running this script."
      );
    }

    if (password.length < 12 || password.length > 72) {
      throw new Error("Admin password must be between 12 and 72 characters.");
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      throw new Error("Please provide a valid admin email address.");
    }

    await connectDatabase();

    const existingAdmin = await User.findOne({ role: "admin" });

    if (existingAdmin) {
      throw new Error(
        "An admin account already exists. First-admin setup can only run once."
      );
    }

    const existingAccount = await User.findOne({
      $or: [{ email }, { phone }],
    });

    if (existingAccount) {
      throw new Error(
        "This email or phone number is already registered. Use different details."
      );
    }

    const hashedPassword = await hashPassword(password);

    await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "admin",
      isEmailVerified: true,
      isPhoneVerified: true,
      isActive: true,
    });

    console.log("Admin account created successfully.");
    console.log(`Admin email: ${email}`);
  } catch (error) {
    console.error(
      "Admin setup failed:",
      error instanceof Error ? error.message : error
    );
    process.exitCode = 1;
  } finally {
    delete process.env.ADMIN_PASSWORD;
    await mongoose.disconnect();
  }
};

void createAdmin();
