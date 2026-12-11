
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";

import connectDatabase from "./config/database.js";
import { ensureInitialSpecialFoods } from "./scripts/seedSpecialFoods.js";

import authRoutes from "./routes/authRoutes.js";
import protectedRoutes from "./routes/protectedRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import adminOrderRoutes from "./routes/adminOrderRoutes.js";
import adminProductRoutes from "./routes/adminProductRoutes.js";
import foodRoutes from "./routes/foodRoutes.js";
import adminFoodRoutes from "./routes/adminFoodRoutes.js";
import adminCustomerRoutes from "./routes/adminCustomerRoutes.js";
import adminSettingsRoutes from "./routes/adminSettingsRoutes.js";
import specialFoodRequestRoutes from "./routes/specialFoodRequestRoutes.js";
import adminSpecialFoodRequestRoutes from "./routes/adminSpecialFoodRequestRoutes.js";
import { adminEntryRateLimiter, authRateLimiter } from "./middleware/rateLimiters.js";
const app = express();

const PORT = Number(process.env.PORT) || 5001;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const isProduction = process.env.NODE_ENV === "production";
const isLocalOrigin = (origin: string): boolean => {
  try {
    const hostname = new URL(origin).hostname;
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
};
const allowedClientOrigins = new Set([
  "https://ammasfoodsandpickles.com",
  "https://www.ammasfoodsandpickles.com",
  ...(!isProduction || !isLocalOrigin(CLIENT_URL) ? [CLIENT_URL] : []),
  ...(process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin && (!isProduction || !isLocalOrigin(origin))),
]);

if (!isProduction) {
  allowedClientOrigins.add("http://localhost:5173");
  allowedClientOrigins.add("http://127.0.0.1:5173");
}

try {
  const configuredClientUrl = new URL(CLIENT_URL);
  if (!isProduction && configuredClientUrl.hostname === "localhost") {
    configuredClientUrl.hostname = "127.0.0.1";
    allowedClientOrigins.add(configuredClientUrl.origin);
  } else if (!isProduction && configuredClientUrl.hostname === "127.0.0.1") {
    configuredClientUrl.hostname = "localhost";
    allowedClientOrigins.add(configuredClientUrl.origin);
  }
} catch {
  // Keep the configured origin as-is; invalid URLs will fail CORS checks.
}

// ============================================
// SECURITY MIDDLEWARE
// ============================================

app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedClientOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin is not allowed by CORS"));
    },
    credentials: true,
    exposedHeaders: ["Retry-After", "RateLimit", "RateLimit-Policy"],
  })
);

// ============================================
// REQUEST PARSING
// ============================================

// Payment evidence can contain an optional base64 screenshot capped at 2 MB by its controller.
app.use(express.json({ limit: "3mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ============================================
// API RATE LIMITING
// ============================================

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: (req) => {
    const path = req.path;
    return path.startsWith("/auth/") || path === "/auth" ||
      path === "/admin/orders" || path.startsWith("/admin/orders/") ||
      path === "/admin/special-food-requests" || path.startsWith("/admin/special-food-requests/");
  },
});

app.use("/api", apiLimiter);

// ============================================
// API ROUTES
// ============================================

// Authentication
app.use("/api/auth", authRateLimiter, authRoutes);

// Existing protected routes
app.use("/api", protectedRoutes);

// Public food catalogue
app.use("/api/foods", foodRoutes);
app.use("/api/products", productRoutes);

// Customer orders
app.use("/api/orders", orderRoutes);
app.use("/api/special-food-requests", specialFoodRequestRoutes);

// Admin orders
app.use("/api/admin/orders", adminEntryRateLimiter, adminOrderRoutes);

// Admin products
app.use("/api/admin/products", adminProductRoutes);

// Admin foods
app.use("/api/admin/foods", adminFoodRoutes);

// Admin customers
app.use("/api/admin/customers", adminCustomerRoutes);

// Admin settings
app.use("/api/admin/settings", adminSettingsRoutes);
app.use(
  "/api/admin/special-food-requests",
  adminEntryRateLimiter,
  adminSpecialFoodRequestRoutes
);

// ============================================
// HEALTH CHECK
// ============================================

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Amma's Foods and Pickles API is running",
  });
});

app.get("/api/health", (_req, res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      message: "Database connection is unavailable",
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: "API is healthy",
    timestamp: new Date().toISOString(),
  });
});

// ============================================
// START SERVER
// ============================================

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();
    await ensureInitialSpecialFoods();

    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`Backend listening on port ${PORT}`);
    });

    const shutdown = (signal: string): void => {
      console.log(`${signal} received; shutting down gracefully`);
      server.close(() => {
        void mongoose
          .disconnect()
          .then(() => process.exit(0))
          .catch((error: unknown) => {
            console.error("Error closing database connection:", error);
            process.exit(1);
          });
      });
    };

    process.once("SIGTERM", () => shutdown("SIGTERM"));
    process.once("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("Unable to start backend:", error);
    process.exit(1);
  }
};

startServer();
