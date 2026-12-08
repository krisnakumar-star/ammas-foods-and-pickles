
import crypto from "crypto";
import mongoose from "mongoose";
import PasswordResetToken from "../models/PasswordResetToken.js";

export const createPasswordResetToken = async (
  userId: mongoose.Types.ObjectId
): Promise<string> => {
  // Generate a secure random token
  const resetToken = crypto.randomBytes(32).toString("hex");

  // Store only its SHA-256 hash
  const tokenHash = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  // Invalidate previous reset tokens for this user
  await PasswordResetToken.deleteMany({ userId });

  // Save the new token with a 20-minute expiry
  await PasswordResetToken.create({
    userId,
    tokenHash,
    expiresAt: new Date(Date.now() + 20 * 60 * 1000),
    used: false,
  });

  // Return the raw token for the reset link
  return resetToken;
};

export const hashResetToken = (token: string): string => {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
};
