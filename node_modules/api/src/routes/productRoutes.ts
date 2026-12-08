
import { Router } from "express";

import {
  getPublicProducts,
  getPublicProductById,
} from "../controllers/adminProductController.js";

const router = Router();

router.get("/", getPublicProducts);
router.get("/:productId", getPublicProductById);

export default router;
