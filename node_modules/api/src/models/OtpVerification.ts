
import mongoose, { Document, Schema } from "mongoose";

export type OtpPurpose = "phone_verification" | "mobile_login";

export interface IOtpVerification extends Document {
  phone: string;
  otpHash: string;
  purpose: OtpPurpose;
  expiresAt: Date;
  attempts: number;
  verified: boolean;
  createdAt: Date;
}

const otpVerificationSchema = new Schema<IOtpVerification>(
  {
    phone: {
      type: String,
      required: true,
      index: true,
    },

    otpHash: {
      type: String,
      required: true,
    },

    purpose: {
      type: String,
      enum: ["phone_verification", "mobile_login"],
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    verified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

otpVerificationSchema.index({ phone: 1, purpose: 1 });

const OtpVerification = mongoose.model<IOtpVerification>(
  "OtpVerification",
  otpVerificationSchema
);

export default OtpVerification;
