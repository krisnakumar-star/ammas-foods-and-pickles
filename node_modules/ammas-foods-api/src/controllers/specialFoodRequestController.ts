
import { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";

import User from "../models/User.js";
import Food from "../models/Food.js";
import SpecialFoodRequest from "../models/SpecialFoodRequest.js";
import ShopSettings from "../models/ShopSettings.js";

interface AuthUser {
  id: string;
  role: "admin" | "customer";
}

interface RequestItem {
  foodId: string;
  quantity: number;
}

interface CreateSpecialFoodRequestBody {
  customerName?: string;
  customerPhone?: string;
  items: RequestItem[];
  preferredDate: string;
  deliveryAddress: string;
  city: string;
  notes?: string;
}

// ============================================
// DATE HELPERS
// ============================================

const getStartOfDay = (date: Date): Date => {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
};

const isWeekend = (date: Date): boolean => {
  const day = date.getDay();
  return day === 0 || day === 6;
};

// ============================================
// CREATE SPECIAL FOOD REQUEST
// POST /api/special-food-requests
// ============================================

export const createSpecialFoodRequest = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authUser = res.locals.authUser as AuthUser | undefined;

    if (!authUser || authUser.role !== "customer") {
      res.status(403).json({
        success: false,
        message: "Only customers can submit special food requests.",
      });
      return;
    }

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      res.status(400).json({ success: false, message: "A valid special food request is required." });
      return;
    }
    const body = req.body as CreateSpecialFoodRequestBody;
    let shopSettings = await ShopSettings.findOne();
    if (!shopSettings) shopSettings = await ShopSettings.create({});
    if (!shopSettings.shopIsOpen) {
      res.status(503).json({ success: false, message: "The shop is currently closed and cannot accept requests." });
      return;
    }

    // Validate items
    if (!Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({
        success: false,
        message: "Please select at least one food item.",
      });
      return;
    }

    if (body.items.length > 20) {
      res.status(400).json({
        success: false,
        message: "You can request a maximum of 20 different food items.",
      });
      return;
    }

    // Validate delivery address
    if (
      typeof body.deliveryAddress !== "string" ||
      body.deliveryAddress.trim().length < 5 ||
      body.deliveryAddress.length > 500
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid delivery address.",
      });
      return;
    }

    // Validate city
    if (
      typeof body.city !== "string" ||
      body.city.trim().length < 2 ||
      body.city.length > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid city.",
      });
      return;
    }

    // Validate notes
    if (
      body.notes !== undefined &&
      (typeof body.notes !== "string" || body.notes.length > 1000)
    ) {
      res.status(400).json({
        success: false,
        message: "Notes cannot exceed 1000 characters.",
      });
      return;
    }

    // Validate preferred date
    if (
      typeof body.preferredDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(body.preferredDate)
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid preferred date in YYYY-MM-DD format.",
      });
      return;
    }

    const [year, month, day] = body.preferredDate
      .split("-")
      .map(Number);

    const preferredDate = new Date(year, month - 1, day);

    if (
      preferredDate.getFullYear() !== year ||
      preferredDate.getMonth() !== month - 1 ||
      preferredDate.getDate() !== day
    ) {
      res.status(400).json({
        success: false,
        message: "The preferred date is invalid.",
      });
      return;
    }

    const today = getStartOfDay(new Date());

    if (preferredDate <= today) {
      res.status(400).json({
        success: false,
        message: "Please select a future date.",
      });
      return;
    }

    // Validate item quantities and combine duplicate food IDs
    const quantityMap = new Map<string, number>();

    for (const item of body.items) {
      if (
        !item ||
        typeof item.foodId !== "string" ||
        !item.foodId.trim() ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 100
      ) {
        res.status(400).json({
          success: false,
          message: "One or more food request items are invalid.",
        });
        return;
      }

      const foodId = item.foodId.trim();
      const quantity = (quantityMap.get(foodId) || 0) + item.quantity;

      if (quantity > 100) {
        res.status(400).json({
          success: false,
          message: "Maximum quantity per food item is 100.",
        });
        return;
      }

      quantityMap.set(foodId, quantity);
    }

    // Fetch authenticated customer details
    const customer = await User.findById(authUser.id).select(
      "name email phone role isActive"
    );

    if (
      !customer ||
      customer.role !== "customer" ||
      !customer.isActive
    ) {
      res.status(401).json({
        success: false,
        message: "Your customer account is unavailable.",
      });
      return;
    }

    const customerName = customer.name.trim();
    const submittedPhone = customer.phone.trim();
    const normalizedPhone = typeof submittedPhone === "string"
      ? submittedPhone.replace(/[\s()-]/g, "")
      : "";
    const customerPhone = normalizedPhone.replace(/\D/g, "");
    if (customerName.length < 2 || customerName.length > 100) {
      res.status(400).json({ success: false, message: "Customer name must be between 2 and 100 characters." });
      return;
    }
    if (!/^\+?(?:91)?[6-9]\d{9}$/.test(normalizedPhone)) {
      res.status(400).json({ success: false, message: "Enter a valid Indian mobile number." });
      return;
    }

    // Fetch trusted food details from MongoDB
    const foodIds = [...quantityMap.keys()];

    const foods = await Food.find({
      foodId: { $in: foodIds },
      isActive: true,
      isCustomerVisible: true,
      availability: { $in: shopSettings.weekendSpecialsEnabled ? ["available", "weekends_only"] : ["available"] },
    });

    if (foods.length !== foodIds.length) {
      res.status(400).json({
        success: false,
        message: "One or more selected foods are unavailable.",
      });
      return;
    }

    // Check minimum quantities and advance-order requirements
    let requiredAdvanceDays = 2;

    for (const food of foods) {
      const quantity = quantityMap.get(food.foodId) || 0;

      if (quantity < food.minimumQuantity) {
        res.status(400).json({
          success: false,
          message: `${food.name} requires a minimum quantity of ${food.minimumQuantity}.`,
          foodId: food.foodId,
          minimumQuantity: food.minimumQuantity,
          requestedQuantity: quantity,
        });
        return;
      }

      if (food.requiresAdvanceOrder) {
        requiredAdvanceDays = Math.max(
          requiredAdvanceDays,
          food.advanceOrderDays
        );
      }

      if (
        food.availability === "weekends_only" &&
        (!shopSettings.weekendSpecialsEnabled || !isWeekend(preferredDate))
      ) {
        res.status(400).json({
          success: false,
          message: `${food.name} is available for weekend requests only.`,
          foodId: food.foodId,
        });
        return;
      }
    }

    const minimumAllowedDate = new Date(today);
    minimumAllowedDate.setDate(
      minimumAllowedDate.getDate() + requiredAdvanceDays
    );

    if (preferredDate < minimumAllowedDate) {
      res.status(400).json({
        success: false,
        message: `Please submit this request at least ${requiredAdvanceDays} days in advance.`,
        requiredAdvanceDays,
      });
      return;
    }

    // Build request items using trusted database prices.
    // These prices are snapshots, not confirmed final quotations.
    const requestItems = foods.map((food) => ({
      foodId: food.foodId,
      foodName: food.name,
      quantity: quantityMap.get(food.foodId) || 0,
      unitPriceAtRequest: food.price,
      priceType: food.priceType,
    }));

    // Generate unique request number
    const requestNumber =
      `AMF-SF-${Date.now()}-${randomBytes(3)
        .toString("hex")
        .toUpperCase()}`;

    // Save request as pending.
    // Admin approval is always required.
    const specialFoodRequest = await SpecialFoodRequest.create({
      requestNumber,
      customerId: customer._id,
      items: requestItems,
      preferredDate,
      deliveryAddress: body.deliveryAddress.trim(),
      city: body.city.trim(),
      customerName,
      customerPhone,
      customerEmail: customer.email,
      notes: body.notes?.trim(),
      status: "pending",
      statusHistory: [{
        toStatus: "pending",
        changedBy: customer._id,
        changedAt: new Date(),
      }],
    });

    res.status(201).json({
      success: true,
      message:
        "Your special food request has been submitted. The shop will review and confirm availability and pricing.",
      request: {
        requestNumber: specialFoodRequest.requestNumber,
        items: specialFoodRequest.items,
        preferredDate: specialFoodRequest.preferredDate,
        deliveryAddress: specialFoodRequest.deliveryAddress,
        city: specialFoodRequest.city,
        status: specialFoodRequest.status,
        createdAt: specialFoodRequest.createdAt,
      },
      confirmationRequired: true,
    });
  } catch (error) {
    console.error("Create special food request error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit your food request.",
    });
  }
};

// ============================================
// GET CUSTOMER SPECIAL FOOD REQUESTS
// GET /api/special-food-requests/my-requests
// ============================================

export const getMySpecialFoodRequests = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authUser = res.locals.authUser as AuthUser | undefined;

    if (!authUser || authUser.role !== "customer") {
      res.status(403).json({
        success: false,
        message: "Customer access required.",
      });
      return;
    }

    const requestedPage = Number(req.query.page) || 1;
    const requestedLimit = Number(req.query.limit) || 10;

    const page = Math.max(1, Math.floor(requestedPage));
    const limit = Math.min(
      50,
      Math.max(1, Math.floor(requestedLimit))
    );

    const [requests, totalRequests] = await Promise.all([
      SpecialFoodRequest.find({
        customerId: authUser.id,
      })
        .select("requestNumber items preferredDate deliveryAddress city customerName customerPhone customerEmail notes status confirmedTotalPrice adminResponse reviewedAt createdAt updatedAt")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      SpecialFoodRequest.countDocuments({
        customerId: authUser.id,
      }),
    ]);

    res.status(200).json({
      success: true,
      message: "Your special food requests were retrieved successfully.",
      requests,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalRequests / limit),
        totalRequests,
        limit,
      },
    });
  } catch (error) {
    console.error("Get special food requests error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your food requests.",
    });
  }
};

// ============================================
// CANCEL CUSTOMER SPECIAL FOOD REQUEST
// PATCH /api/special-food-requests/:requestId/cancel
// ============================================

export const cancelMySpecialFoodRequest = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authUser = res.locals.authUser as AuthUser | undefined;

    if (!authUser || authUser.role !== "customer") {
      res.status(403).json({
        success: false,
        message: "Customer access required.",
      });
      return;
    }

    const { requestId } = req.params;

    const specialFoodRequest =
      await SpecialFoodRequest.findOne({
        _id: requestId,
        customerId: authUser.id,
      });

    if (!specialFoodRequest) {
      res.status(404).json({
        success: false,
        message: "Special food request not found.",
      });
      return;
    }

    if (specialFoodRequest.status !== "pending") {
      res.status(400).json({
        success: false,
        message:
          "Only pending requests can be cancelled. Please contact the shop for assistance.",
      });
      return;
    }

    specialFoodRequest.statusHistory.push({
      fromStatus: "pending",
      toStatus: "cancelled",
      changedBy: new mongoose.Types.ObjectId(authUser.id),
      changedAt: new Date(),
    });
    specialFoodRequest.status = "cancelled";

    await specialFoodRequest.save();

    res.status(200).json({
      success: true,
      message: "Your special food request has been cancelled.",
      request: {
        requestNumber: specialFoodRequest.requestNumber,
        status: specialFoodRequest.status,
      },
    });
  } catch (error) {
    console.error("Cancel special food request error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to cancel your food request.",
    });
  }
};
