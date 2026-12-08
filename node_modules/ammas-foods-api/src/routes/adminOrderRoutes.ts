
import { Router } from "express";

import {
  createAdminOrder,
  getAllOrders,
  getOrderById,
  getPaymentSummary,
  generatePaymentInstructions,
  getPaymentScreenshot,
  updateOrder,
  getDeliveryConfirmations,
  markOrderShipped,
  reviewDeliveryConfirmation,
} from "../controllers/adminOrderController.js";

import {
  authenticate,
  adminOnly,
} from "../middleware/authMiddleware.js";
import { adminMutationRateLimiter, adminReadRateLimiter } from "../middleware/rateLimiters.js";

const router = Router();

// All routes require an authenticated admin
router.use(authenticate, adminOnly);

// GET /api/admin/orders
router.get("/", adminReadRateLimiter, getAllOrders);
router.get("/payment-summary", adminReadRateLimiter, getPaymentSummary);
router.get("/delivery-confirmations", adminReadRateLimiter, getDeliveryConfirmations);

// POST /api/admin/orders
router.post("/", adminMutationRateLimiter, createAdminOrder);

// GET /api/admin/orders/:orderId
router.get("/:orderId", adminReadRateLimiter, getOrderById);
router.get("/:orderId/payment-screenshot", adminReadRateLimiter, getPaymentScreenshot);
router.post("/:orderId/shipment", adminMutationRateLimiter, markOrderShipped);
router.post("/:orderId/delivery-confirmation", adminMutationRateLimiter, reviewDeliveryConfirmation);

router.post("/:orderId/payment-instructions", adminMutationRateLimiter, generatePaymentInstructions);

// PATCH /api/admin/orders/:orderId
router.patch("/:orderId", adminMutationRateLimiter, updateOrder);

export default router;
