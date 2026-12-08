
import { Router } from "express";

import {
  createSpecialFoodRequest,
  getMySpecialFoodRequests,
  cancelMySpecialFoodRequest,
} from "../controllers/specialFoodRequestController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { customerMutationRateLimiter } from "../middleware/rateLimiters.js";

const router = Router();

// All special food request endpoints require authentication
router.use(authenticate);

// POST /api/special-food-requests
router.post("/", customerMutationRateLimiter, createSpecialFoodRequest);

// GET /api/special-food-requests/my-requests
router.get("/my-requests", getMySpecialFoodRequests);

// PATCH /api/special-food-requests/:requestId/cancel
router.patch("/:requestId/cancel", customerMutationRateLimiter, cancelMySpecialFoodRequest);

export default router;
