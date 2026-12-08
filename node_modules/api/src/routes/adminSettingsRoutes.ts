
import { Router } from "express";

import {
  getShopSettings,
  updateShopSettings,
} from "../controllers/settingsController.js";

import { authenticate, adminOnly } from "../middleware/authMiddleware.js";

const router = Router();

// Only authenticated admins can access shop settings
router.use(authenticate, adminOnly);

// GET shop settings
router.get("/", getShopSettings);

// UPDATE shop settings
router.put("/", updateShopSettings);

export default router;
