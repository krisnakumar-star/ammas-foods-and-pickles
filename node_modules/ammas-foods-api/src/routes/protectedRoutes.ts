
import { Router, Request, Response } from "express";

import {
  authenticate,
  adminOnly,
  customerOnly,
} from "../middleware/authMiddleware.js";
import User from "../models/User.js";
import ShopSettings from "../models/ShopSettings.js";

const router = Router();

router.get("/shop/settings", async (_req, res) => {
  try {
    let settings = await ShopSettings.findOne();
    if (!settings) settings = await ShopSettings.create({});
    res.status(200).json({
      success: true,
      settings: {
        minimumOrderAmount: settings.minimumOrderAmount,
        bulkDiscountEnabled: settings.bulkDiscountEnabled,
        bulkDiscountThreshold: settings.bulkDiscountThreshold,
        bulkDiscountPercentage: settings.bulkDiscountPercentage,
        localDeliveryCities: settings.localDeliveryCities,
        localMinimumWeightGrams: settings.localMinimumWeightGrams,
        localDeliveryMethod: settings.localDeliveryMethod,
        customerPaysLocalDelivery: settings.customerPaysLocalDelivery,
        outsideCityDeliveryMethod: settings.outsideCityDeliveryMethod,
        confirmCourierCharges: settings.confirmCourierCharges,
        whatsappNumber: settings.whatsappNumber,
        shopIsOpen: settings.shopIsOpen,
        weekendSpecialsEnabled: settings.weekendSpecialsEnabled,
      },
    });
  } catch {
    res.status(500).json({ success: false, message: "Unable to load shop availability." });
  }
});

// Admin-only test endpoint
router.get(
  "/admin/dashboard",
  authenticate,
  adminOnly,
  (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: "Welcome to the Amma's Foods admin dashboard",
    });
  }
);

// Customer-only test endpoint
router.get(
  "/customer/profile",
  authenticate,
  customerOnly,
  async (_req: Request, res: Response) => {
    try {
      const authUser = res.locals.authUser as { id: string };
      const user = await User.findById(authUser.id)
        .select("name email phone role")
        .lean();

      if (!user) {
        res.status(404).json({ success: false, message: "Customer not found" });
        return;
      }

      res.status(200).json({ success: true, user });
    } catch {
      res.status(500).json({ success: false, message: "Unable to load customer profile" });
    }
  }
);

export default router;
