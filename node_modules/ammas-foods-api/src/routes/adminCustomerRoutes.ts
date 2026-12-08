
import { Router } from "express";

import {
  getAllCustomers,
  getCustomerById,
  updateCustomerStatus,
} from "../controllers/adminCustomerController.js";

import { authenticate, adminOnly } from "../middleware/authMiddleware.js";

const router = Router();

// All customer-management routes require admin authentication
router.use(authenticate, adminOnly);

// GET all customers
router.get("/", getAllCustomers);

// GET individual customer profile and order history
router.get("/:customerId", getCustomerById);

// ACTIVATE / DEACTIVATE customer account
router.patch("/:customerId/status", updateCustomerStatus);

export default router;
