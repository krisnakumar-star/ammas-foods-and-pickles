
import { Request, Response } from "express";
import { z } from "zod";
import crypto from "crypto";

import User from "../models/User.js";
import PasswordResetToken from "../models/PasswordResetToken.js";
import RefreshToken from "../models/RefreshToken.js";

import {
  hashPassword,
  comparePassword,
} from "../utils/password.js";

import {
  verifyRefreshToken,
} from "../utils/token.js";

import {
  createSession,
  rotateSession,
  revokeSession,
} from "../utils/session.js";

import {
  sendPasswordResetEmail,
} from "../services/emailService.js";

// ==========================================
// VALIDATION SCHEMAS
// ==========================================

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),

  email: z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),

  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,14}$/, "Invalid phone number"),

  password: z.string().min(8).max(72),
});

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),

  password: z.string().min(8).max(72),
});

const emailSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),
});

// ==========================================
// REFRESH COOKIE CONFIGURATION
// ==========================================

const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

// ==========================================
// CUSTOMER REGISTRATION
// ==========================================

export const registerCustomer = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Please check your registration details",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { name, email, phone, password } = parsed.data;

    const existingUser = await User.findOne({
      $or: [{ email }, { phone }],
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: "An account with this email or phone already exists",
      });
      return;
    }

    const hashedPassword = await hashPassword(password);

    const user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "customer",
      isEmailVerified: false,
      isPhoneVerified: false,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Customer registration error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to register your account",
    });
  }
};

// ==========================================
// CUSTOMER EMAIL/PASSWORD LOGIN
// ==========================================

export const customerLogin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid email or password format",
      });
      return;
    }

    const { email, password } = parsed.data;

    const user = await User.findOne({ email }).select("+password");

    if (!user || user.role !== "customer" || !user.password) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        success: false,
        message: "Your account has been disabled",
      });
      return;
    }

    const passwordMatches = await comparePassword(
      password,
      user.password
    );

    if (!passwordMatches) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
      return;
    }

    const session = await createSession({
      userId: user._id.toString(),
      role: "customer",
    });

    res.cookie(
      "refreshToken",
      session.refreshToken,
      refreshCookieOptions
    );

    res.status(200).json({
      success: true,
      message: "Login successful",
      accessToken: session.accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Customer login error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to log in",
    });
  }
};

// ==========================================
// ADMIN EMAIL/PASSWORD LOGIN
// ==========================================

export const adminLogin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid email or password format",
      });
      return;
    }

    const { email, password } = parsed.data;

    const user = await User.findOne({ email }).select("+password");

    if (!user || user.role !== "admin" || !user.password) {
      res.status(401).json({
        success: false,
        message: "Invalid admin credentials",
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        success: false,
        message: "This admin account has been disabled",
      });
      return;
    }

    const passwordMatches = await comparePassword(
      password,
      user.password
    );

    if (!passwordMatches) {
      res.status(401).json({
        success: false,
        message: "Invalid admin credentials",
      });
      return;
    }

    const session = await createSession({
      userId: user._id.toString(),
      role: "admin",
    });

    res.cookie(
      "refreshToken",
      session.refreshToken,
      refreshCookieOptions
    );

    res.status(200).json({
      success: true,
      message: "Admin login successful",
      accessToken: session.accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Admin login error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to log in",
    });
  }
};

// ==========================================
// FORGOT PASSWORD
// ==========================================

export const forgotPassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const parsed = emailSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
      return;
    }

    const { email } = parsed.data;

    const user = await User.findOne({
      email,
      isActive: true,
    });

    const genericMessage =
      "If an account exists with this email, password reset instructions will be sent.";

    // Do not reveal whether an email is registered.
    if (!user) {
      res.status(200).json({
        success: true,
        message: genericMessage,
      });
      return;
    }

    // Generate a secure random token.
    const rawToken = crypto.randomBytes(32).toString("hex");

    // Hash token before storing it.
    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    // Invalidate previous reset links.
    await PasswordResetToken.deleteMany({
      userId: user._id,
    });

    // Store the hashed token for 20 minutes.
    await PasswordResetToken.create({
      userId: user._id,
      tokenHash,
      expiresAt: new Date(Date.now() + 20 * 60 * 1000),
      used: false,
    });

    const frontendUrl =
      process.env.CLIENT_URL || "http://localhost:5173";

    const resetUrl =
      `${frontendUrl}/reset-password?token=${rawToken}`;

    try {
      // Send password-reset email through Mailjet.
      await sendPasswordResetEmail({
        email: user.email,
        name: user.name,
        resetUrl,
      });
    } catch (emailError) {
      // Remove unused token if email delivery fails.
      await PasswordResetToken.deleteOne({
        tokenHash,
      });

      console.error("Password reset email failed:", emailError);

      res.status(503).json({
        success: false,
        message: "Unable to send the password reset email right now. Please try again later.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to process password reset request.",
    });
  }
};

// ==========================================
// RESET PASSWORD
// ==========================================

export const resetPassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const resetSchema = z.object({
      token: z.string().min(32).max(128),
      newPassword: z.string().min(8).max(72),
    });

    const parsed = resetSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid token and password of 8–72 characters.",
      });
      return;
    }

    const { token, newPassword } = parsed.data;

    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // Atomically consume the token so it cannot be used twice.
    const resetRecord = await PasswordResetToken.findOneAndDelete({
      tokenHash,
      used: false,
      expiresAt: { $gt: new Date() },
    });

    if (!resetRecord) {
      res.status(400).json({
        success: false,
        message: "Reset link is invalid or expired. Request a new one.",
      });
      return;
    }

    const user = await User.findById(
      resetRecord.userId
    ).select("+password");

    if (!user || !user.isActive) {
      res.status(400).json({
        success: false,
        message: "Unable to reset password. Request a new link.",
      });
      return;
    }

    // Hash and update the new password.
    user.password = await hashPassword(newPassword);
    await user.save();

    // Invalidate any other reset links.
    await PasswordResetToken.deleteMany({
      userId: user._id,
    });

    // Revoke every existing refresh session.
    await RefreshToken.deleteMany({
      userId: user._id,
    });

    res.status(200).json({
      success: true,
      message: "Password reset successfully. Please log in again.",
    });
  } catch (error) {
    console.error("Reset password error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to reset password.",
    });
  }
};

// ==========================================
// REFRESH ACCESS TOKEN
// ==========================================

export const refreshAccessToken = async (
  req: Request,
  res: Response
): Promise<void> => {
  const oldToken = req.cookies?.refreshToken;

  try {
    if (!oldToken) {
      res.status(401).json({
        success: false,
        message: "Refresh session missing. Please log in again.",
      });
      return;
    }

    const payload = verifyRefreshToken(oldToken);

    if (
      !payload.userId ||
      !["admin", "customer"].includes(payload.role)
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid refresh session",
      });
      return;
    }

    const user = await User.findById(payload.userId);

    if (!user || !user.isActive || user.role !== payload.role) {
      await revokeSession(oldToken);

      res.clearCookie("refreshToken", refreshCookieOptions);

      res.status(401).json({
        success: false,
        message: "Account unavailable. Please log in again.",
      });
      return;
    }

    const session = await rotateSession(oldToken, {
      userId: user._id.toString(),
      role: user.role,
    });

    if (!session) {
      res.clearCookie("refreshToken", refreshCookieOptions);

      res.status(401).json({
        success: false,
        message: "Session expired or already used. Please log in again.",
      });
      return;
    }

    res.cookie(
      "refreshToken",
      session.refreshToken,
      refreshCookieOptions
    );

    res.status(200).json({
      success: true,
      message: "Session renewed",
      accessToken: session.accessToken,
    });
  } catch (error) {
    if (oldToken) {
      try {
        await revokeSession(oldToken);
      } catch {
        // Preserve the authentication error response.
      }
    }

    res.clearCookie("refreshToken", refreshCookieOptions);

    res.status(401).json({
      success: false,
      message: "Invalid or expired refresh session",
    });
  }
};

// ==========================================
// LOGOUT
// ==========================================

export const logout = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (refreshToken) {
      await revokeSession(refreshToken);
    }

    res.clearCookie("refreshToken", refreshCookieOptions);

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to log out",
    });
  }
};
