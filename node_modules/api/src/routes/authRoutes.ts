
import { Router } from "express";

import {
  registerCustomer,
  customerLogin,
  adminLogin,
  refreshAccessToken,
  logout,
  forgotPassword,
resetPassword,
} from "../controllers/authController.js";

const router = Router();

router.post("/register", registerCustomer);
router.post("/customer/login", customerLogin);
router.post("/admin/login", adminLogin);

router.post("/refresh", refreshAccessToken);
router.post("/logout", logout);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

export default router;
