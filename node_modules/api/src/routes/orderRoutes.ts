
import { Router } from "express";

import {
  createOrder,
  getMyOrderById,
  getMyOrders,
  submitPaymentScreenshot,
  requestDeliveryConfirmation,
} from "../controllers/orderController.js";

import {
  authenticate,
  customerOnly,
} from "../middleware/authMiddleware.js";
import { customerMutationRateLimiter } from "../middleware/rateLimiters.js";

const router = Router();

// ============================================
// CUSTOMER ORDER ROUTES
// ============================================

// Create a new order
// POST /api/orders
router.post(
  "/",
  authenticate,
  customerOnly,
  customerMutationRateLimiter,
  createOrder
);

// Get logged-in customer's order history
// GET /api/orders/my-orders
router.get(
  "/my-orders",
  authenticate,
  customerOnly,
  getMyOrders
);

router.get("/:orderId", authenticate, customerOnly, getMyOrderById);
router.post("/:orderId/payment-screenshot", authenticate, customerOnly, customerMutationRateLimiter, submitPaymentScreenshot);
router.post("/:orderId/delivery-confirmation", authenticate, customerOnly, customerMutationRateLimiter, requestDeliveryConfirmation);

export default router;
