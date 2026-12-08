import "dotenv/config";
import mongoose from "mongoose";
import connectDatabase from "../config/database.js";
import User from "../models/User.js";

try {
  await connectDatabase();

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const phone = process.env.ADMIN_PHONE?.trim();

  const user = await User.findOne({
    $or: [
      ...(email ? [{ email }] : []),
      ...(phone ? [{ phone }] : [])
    ]
  }).select("name email phone role isActive");

  if (!user) {
    console.log("No matching account found.");
  } else {
    console.log("Matching account:");
    console.log({
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      active: user.isActive
    });
  }
} finally {
  await mongoose.disconnect();
}
