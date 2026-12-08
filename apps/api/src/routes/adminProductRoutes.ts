
import { Router } from "express";

import {
  getAllProducts,
  createProduct,
  updateProduct,
  toggleProductAvailability,
  deleteProduct,
} from "../controllers/adminProductController.js";

import { authenticate, adminOnly } from "../middleware/authMiddleware.js";

const router = Router();

// Protect every product-management route
router.use(authenticate, adminOnly);

// GET all products
router.get("/", getAllProducts);

// CREATE product
router.post("/", createProduct);

// UPDATE product
router.put("/:productId", updateProduct);

// ENABLE / DISABLE product
router.patch("/:productId/availability", toggleProductAvailability);

// DELETE product
router.delete("/:productId", deleteProduct);

export default router;
