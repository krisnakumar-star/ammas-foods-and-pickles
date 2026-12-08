
import { Request, Response } from "express";
import ShopSettings from "../models/ShopSettings.js";

// GET /api/admin/settings
export const getShopSettings = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    let settings = await ShopSettings.findOne();

    // Create default settings if they don't exist
    if (!settings) {
      settings = await ShopSettings.create({});
    }

    res.status(200).json({
      success: true,
      settings,
    });
  } catch (error) {
    console.error("Get shop settings error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve shop settings",
    });
  }
};

// PUT /api/admin/settings
export const updateShopSettings = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const allowedFields = [
      "shopName",
      "email",
      "phone",
      "whatsappNumber",
      "upiMobileNumber",
      "address",
      "minimumOrderAmount",
      "bulkDiscountEnabled",
      "bulkDiscountThreshold",
      "bulkDiscountPercentage",
      "royalProgramEnabled",
      "royalCustomerLimit",
      "royalDiscountMinimum",
      "royalDiscountMaximum",
      "localDeliveryCities",
      "localMinimumWeightGrams",
      "customerPaysLocalDelivery",
      "confirmCourierCharges",
      "shopIsOpen",
      "weekendSpecialsEnabled",
    ];

    const updates: Record<string, unknown> = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        message: "No valid settings provided",
      });
      return;
    }

    // Validate numeric settings
    const numericFields = [
      "minimumOrderAmount",
      "bulkDiscountThreshold",
      "bulkDiscountPercentage",
      "royalCustomerLimit",
      "royalDiscountMinimum",
      "royalDiscountMaximum",
      "localMinimumWeightGrams",
    ];

    for (const field of numericFields) {
      const value = updates[field];

      if (
        value !== undefined &&
        (typeof value !== "number" || !Number.isFinite(value))
      ) {
        res.status(400).json({
          success: false,
          message: `${field} must be a valid number`,
        });
        return;
      }
    }

    // Validate boolean settings
    const booleanFields = [
      "bulkDiscountEnabled",
      "royalProgramEnabled",
      "customerPaysLocalDelivery",
      "confirmCourierCharges",
      "shopIsOpen",
      "weekendSpecialsEnabled",
    ];

    if (updates.upiMobileNumber !== undefined &&
      (typeof updates.upiMobileNumber !== "string" || (updates.upiMobileNumber.trim() !== "" && !/^(?:91)?[6-9]\d{9}$/.test(updates.upiMobileNumber.trim())))) {
      res.status(400).json({ success: false, message: "UPI mobile number must be a valid Indian mobile number, with optional 91 country code." });
      return;
    }

    for (const field of booleanFields) {
      const value = updates[field];

      if (value !== undefined && typeof value !== "boolean") {
        res.status(400).json({
          success: false,
          message: `${field} must be true or false`,
        });
        return;
      }
    }

    // Validate royal discount range
    const currentSettings = await ShopSettings.findOne();

    const minimumDiscount =
      updates.royalDiscountMinimum ??
      currentSettings?.royalDiscountMinimum ??
      5;

    const maximumDiscount =
      updates.royalDiscountMaximum ??
      currentSettings?.royalDiscountMaximum ??
      10;

    if (
      typeof minimumDiscount !== "number" ||
      typeof maximumDiscount !== "number" ||
      minimumDiscount < 0 ||
      maximumDiscount > 100 ||
      minimumDiscount > maximumDiscount
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid royal customer discount range",
      });
      return;
    }

    // Update existing settings or create defaults
    const settings = await ShopSettings.findOneAndUpdate(
      {},
      { $set: updates },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    res.status(200).json({
      success: true,
      message: "Shop settings updated successfully",
      settings,
    });
  } catch (error) {
    console.error("Update shop settings error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update shop settings",
    });
  }
};
