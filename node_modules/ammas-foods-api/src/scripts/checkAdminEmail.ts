import "dotenv/config";
import mongoose from "mongoose";
import connectDatabase from "../config/database.js";
import User from "../models/User.js";

try {
  await connectDatabase();

  const email = "ammasfoodsand pickels@gmail.com".trim().toLowerCase();

  const user = await User.findOne({ email })
    .select("name email role isActive");

  console.log(user
    ? {
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.isActive
      }
    : "No account found for this email."
  );
} finally {
  await mongoose.disconnect();
}
