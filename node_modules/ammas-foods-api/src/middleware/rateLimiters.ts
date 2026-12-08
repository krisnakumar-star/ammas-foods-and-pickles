import rateLimit from "express-rate-limit";
import type { Request } from "express";

type AuthenticatedAdmin = { id: string; role: "admin" | "customer" };

const adminKey = (req: Request): string => {
  const user = req.res?.locals.authUser as AuthenticatedAdmin | undefined;
  return user?.role === "admin" && user.id ? `admin:${user.id}` : "admin:unauthenticated";
};

const adminLimiterOptions = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: "draft-8" as const,
  legacyHeaders: false,
  keyGenerator: adminKey,
  message: { success: false, message: "Too many requests. Please wait a moment." },
};

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts. Please wait before trying again." },
});

// A coarse IP guard runs before admin authentication to protect token checks;
// authenticated route limits below are then keyed to the verified admin ID.
export const adminEntryRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many admin requests from this network. Please wait a moment." },
});

export const adminReadRateLimiter = rateLimit({
  ...adminLimiterOptions,
  limit: 300,
});

export const adminMutationRateLimiter = rateLimit({
  ...adminLimiterOptions,
  limit: 60,
});

export const customerMutationRateLimiter = rateLimit({
  ...adminLimiterOptions,
  keyGenerator: (req: Request) => {
    const user = req.res?.locals.authUser as AuthenticatedAdmin | undefined;
    return user?.role === "customer" && user.id ? `customer:${user.id}` : "customer:unauthenticated";
  },
  limit: 30,
  message: { success: false, message: "Too many order updates. Please wait a moment." },
});
