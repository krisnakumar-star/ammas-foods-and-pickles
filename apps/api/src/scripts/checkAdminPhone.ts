import "dotenv/config";
import mongoose from "mongoose";
import connectDatabase from "../config/database.js";
import User from "../models/User.js";

try {
  await connectDatabase();

  const user = await User.findOne({
    phone: "9042939326"
  }).select("name email phone role isActive");

  console.log(user
    ? {
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        active: user.isActive
      }
    : "Phone number is available."
  );
} finally {
  await mongoose.disconnect();
}
