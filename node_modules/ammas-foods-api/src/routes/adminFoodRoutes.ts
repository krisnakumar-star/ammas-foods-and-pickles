
import { Router } from "express";

import {
  getAllFoods,
  createFood,
  updateFood,
  toggleFoodAvailability,
  deleteFood,
} from "../controllers/foodController.js";

import {
  authenticate,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = Router();

// Protect all admin food routes
router.use(authenticate, adminOnly);

// GET /api/admin/foods
router.get("/", getAllFoods);

// POST /api/admin/foods
router.post("/", createFood);

// PUT /api/admin/foods/:foodId
router.put("/:foodId", updateFood);

// PATCH /api/admin/foods/:foodId/availability
router.patch("/:foodId/availability", toggleFoodAvailability);

// DELETE /api/admin/foods/:foodId
router.delete("/:foodId", deleteFood);

export default router;
