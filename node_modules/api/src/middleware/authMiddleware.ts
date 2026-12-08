
import { Request, Response, NextFunction } from "express";
import User from "../models/User.js";
import { verifyAccessToken } from "../utils/token.js";

export interface AuthUser {
  id: string;
  role: "admin" | "customer";
}

// Verify access token and load the current account
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Invalid access token",
      });
      return;
    }

    const payload = verifyAccessToken(token);

    if (
      !payload.userId ||
      !["admin", "customer"].includes(payload.role)
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid access token",
      });
      return;
    }

    const user = await User.findById(payload.userId);

    if (!user || !user.isActive || user.role !== payload.role) {
      res.status(401).json({
        success: false,
        message: "Account is unavailable or session is invalid",
      });
      return;
    }

    res.locals.authUser = {
      id: user._id.toString(),
      role: user.role,
    } satisfies AuthUser;

    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired access token",
    });
  }
};

// Admin-only access
export const adminOnly = (
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  const user = res.locals.authUser as AuthUser | undefined;

  if (!user || user.role !== "admin") {
    res.status(403).json({
      success: false,
      message: "Admin access required",
    });
    return;
  }

  next();
};

// Customer-only access
export const customerOnly = (
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  const user = res.locals.authUser as AuthUser | undefined;

  if (!user || user.role !== "customer") {
    res.status(403).json({
      success: false,
      message: "Customer access required",
    });
    return;
  }

  next();
};
