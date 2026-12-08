
import { createHash, randomInt, timingSafeEqual } from "node:crypto";

import OtpVerification, {
  OtpPurpose,
} from "../models/OtpVerification.js";

const OTP_EXPIRY_MINUTES = 5;
const MAX_ATTEMPTS = 5;

export const generateOtp = (): string => {
  return randomInt(100000, 1000000).toString();
};

export const hashOtp = (otp: string): string => {
  return createHash("sha256").update(otp).digest("hex");
};

export const createOtp = async (
  phone: string,
  purpose: OtpPurpose
): Promise<string> => {
  const otp = generateOtp();

  // Invalidate any previously issued OTP for this purpose.
  await OtpVerification.deleteMany({ phone, purpose });

  await OtpVerification.create({
    phone,
    otpHash: hashOtp(otp),
    purpose,
    expiresAt: new Date(
      Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    ),
    attempts: 0,
    verified: false,
  });

  return otp;
};

export const verifyOtp = async (
  phone: string,
  otp: string,
  purpose: OtpPurpose
): Promise<boolean> => {
  const record = await OtpVerification.findOne({
    phone,
    purpose,
    verified: false,
    expiresAt: { $gt: new Date() },
  });

  if (!record || record.attempts >= MAX_ATTEMPTS) {
    return false;
  }

  record.attempts += 1;

  const submittedHash = Buffer.from(hashOtp(otp), "hex");
  const storedHash = Buffer.from(record.otpHash, "hex");

  const matches =
    submittedHash.length === storedHash.length &&
    timingSafeEqual(submittedHash, storedHash);

  if (!matches) {
    await record.save();
    return false;
  }

  record.verified = true;
  await record.save();

  return true;
};
