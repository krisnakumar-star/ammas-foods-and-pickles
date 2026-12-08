import "dotenv/config";
import mongoose from "mongoose";
import connectDatabase from "../config/database.js";
import User from "../models/User.js";

try {
  await connectDatabase();

  const admins = await User.find({ role: "admin" })
    .select("name email isActive createdAt")
    .lean();

  if (admins.length === 0) {
    console.log("No admin account found.");
  } else {
    console.log("\nExisting admin accounts:");
    for (const admin of admins) {
      console.log({
        name: admin.name,
        email: admin.email,
        active: admin.isActive,
        createdAt: admin.createdAt
      });
    }
  }
} catch (error) {
  console.error("Error:", error);
} finally {
  await mongoose.disconnect();
}
