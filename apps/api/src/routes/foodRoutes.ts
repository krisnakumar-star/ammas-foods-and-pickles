
import { Router } from "express";

import {
  getPublicFoods,
  getPublicFoodById,
} from "../controllers/foodController.js";

const router = Router();

// Public customer routes
router.get("/", getPublicFoods);
router.get("/:foodId", getPublicFoodById);

export default router;
