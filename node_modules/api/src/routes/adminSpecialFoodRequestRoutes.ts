
import { Router } from "express";

import {
  getAllSpecialFoodRequests,
  getSpecialFoodRequestById,
  updateSpecialFoodRequest,
} from "../controllers/adminSpecialFoodRequestController.js";

import {
  authenticate,
  adminOnly,
} from "../middleware/authMiddleware.js";
import { adminMutationRateLimiter, adminReadRateLimiter } from "../middleware/rateLimiters.js";

const router = Router();

// Protect every endpoint in this router
router.use(authenticate, adminOnly);

// GET /api/admin/special-food-requests
router.get("/", adminReadRateLimiter, getAllSpecialFoodRequests);

// GET /api/admin/special-food-requests/:requestId
router.get("/:requestId", adminReadRateLimiter, getSpecialFoodRequestById);

// PATCH /api/admin/special-food-requests/:requestId
router.patch("/:requestId", adminMutationRateLimiter, updateSpecialFoodRequest);

export default router;
