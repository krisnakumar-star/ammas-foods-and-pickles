
import { Request, Response } from "express";
import Food from "../models/Food.js";
import ShopSettings from "../models/ShopSettings.js";

// ============================================
// PUBLIC CUSTOMER FOOD APIs
// ============================================

// GET /api/foods
// Fetch active and available foods for customers
export const getPublicFoods = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    let settings = await ShopSettings.findOne();
    if (!settings) settings = await ShopSettings.create({});
    const foods = await Food.find({
      isCustomerVisible: true,
    })
      .select(
        "foodId name category description preparationInfo price priceType image availability isActive isCustomerVisible requiresAdvanceOrder advanceOrderDays minimumQuantity isFeatured"
      )
      .sort({ category: 1, isFeatured: -1, name: 1 })
      .lean();

    res.status(200).json({
      success: true,
      message: "Special foods retrieved successfully",
      count: foods.length,
      shopIsOpen: settings.shopIsOpen,
      weekendSpecialsEnabled: settings.weekendSpecialsEnabled,
      foods,
    });
  } catch (error) {
    console.error("Get public foods error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch special foods",
    });
  }
};

// GET /api/foods/:foodId
// Fetch one active food item
export const getPublicFoodById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { foodId } = req.params;

    const settings = await ShopSettings.findOne();
    if (settings && !settings.shopIsOpen) {
      res.status(404).json({ success: false, message: "The shop is currently closed." });
      return;
    }
    if (!foodId) {
      res.status(400).json({
        success: false,
        message: "Food ID is required",
      });
      return;
    }

    const food = await Food.findOne({
      foodId,
      isActive: true,
      isCustomerVisible: true,
      availability: !settings || settings.weekendSpecialsEnabled
        ? { $ne: "unavailable" }
        : "available",
    })
      .select(
        "foodId name category description preparationInfo price priceType image availability isActive isCustomerVisible requiresAdvanceOrder advanceOrderDays minimumQuantity isFeatured"
      )
      .lean();

    if (!food) {
      res.status(404).json({
        success: false,
        message: "Food item not found or currently unavailable",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Food details retrieved successfully",
      food,
    });
  } catch (error) {
    console.error("Get public food error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch food details",
    });
  }
};

// ============================================
// ADMIN FOOD APIs
// ============================================

// GET /api/admin/foods
export const getAllFoods = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const foods = await Food.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: foods.length,
      foods,
    });
  } catch (error) {
    console.error("Get foods error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch food items",
    });
  }
};

// POST /api/admin/foods
export const createFood = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      foodId,
      name,
      category,
      description,
      preparationInfo,
      price,
      priceType,
      image,
      availability,
      isActive,
      isCustomerVisible,
      requiresAdvanceOrder,
      advanceOrderDays,
      minimumQuantity,
      isFeatured,
    } = req.body;

    if (
      !foodId ||
      typeof foodId !== "string" ||
      !name ||
      typeof name !== "string" ||
      (priceType !== "quotation" && price === undefined) ||
      (image !== undefined && typeof image !== "string")
    ) {
      res.status(400).json({
        success: false,
        message: "Food ID and name are required",
      });
      return;
    }

    if (
      (priceType !== "quotation" && price === undefined) ||
      (price !== undefined &&
        (typeof price !== "number" || !Number.isFinite(price) || price < 0))
    ) {
      res.status(400).json({
        success: false,
        message: "Please enter a valid price",
      });
      return;
    }

    if (category !== undefined && !["Main dishes", "Sweets"].includes(category)) {
      res.status(400).json({ success: false, message: "Category must be Main dishes or Sweets." });
      return;
    }
    if (priceType !== undefined && !["fixed", "quotation"].includes(priceType)) {
      res.status(400).json({ success: false, message: "Price type must be fixed or quotation." });
      return;
    }
    if (availability !== undefined && !["available", "weekends_only", "unavailable"].includes(availability)) {
      res.status(400).json({ success: false, message: "Choose a valid availability setting." });
      return;
    }
    for (const [field, value] of Object.entries({ isActive, isCustomerVisible, requiresAdvanceOrder, isFeatured })) {
      if (value !== undefined && typeof value !== "boolean") {
        res.status(400).json({ success: false, message: `${field} must be true or false.` });
        return;
      }
    }
    if (typeof image === "string" && image.startsWith("data:")) {
      const match = image.match(/^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
      const bytes = match ? Buffer.from(match[1], "base64").byteLength : Infinity;
      if (!match || bytes > 2 * 1024 * 1024) {
        res.status(400).json({ success: false, message: "Upload a JPEG, PNG or WebP image up to 2 MB." });
        return;
      }
    }
    if (description !== undefined && (typeof description !== "string" || description.length > 2000)) {
      res.status(400).json({ success: false, message: "Description cannot exceed 2000 characters." });
      return;
    }
    if (preparationInfo !== undefined && (typeof preparationInfo !== "string" || preparationInfo.length > 500)) {
      res.status(400).json({ success: false, message: "Preparation information cannot exceed 500 characters." });
      return;
    }

    if (
      advanceOrderDays !== undefined &&
      (!Number.isInteger(advanceOrderDays) || advanceOrderDays < 0)
    ) {
      res.status(400).json({
        success: false,
        message: "Advance order days must be a non-negative integer",
      });
      return;
    }

    if (
      minimumQuantity !== undefined &&
      (!Number.isInteger(minimumQuantity) || minimumQuantity < 1)
    ) {
      res.status(400).json({
        success: false,
        message: "Minimum quantity must be at least 1",
      });
      return;
    }

    const normalizedName = new RegExp(`^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    const existingFood = await Food.findOne({
      $or: [{ foodId: foodId.trim().toLowerCase() }, { name: normalizedName }],
    });

    if (existingFood) {
      res.status(409).json({
        success: false,
        message: "Food item with this ID already exists",
      });
      return;
    }

    const food = await Food.create({
      foodId: foodId.trim(),
      name: name.trim(),
      category: category ?? "Main dishes",
      description: description || "",
      preparationInfo: preparationInfo || "",
      price: price ?? 0,
      priceType: priceType ?? "fixed",
      image: image?.trim() || "/images/special-food-placeholder.svg",
      availability: availability ?? "weekends_only",
      isActive: isActive ?? true,
      isCustomerVisible: isCustomerVisible ?? true,
      requiresAdvanceOrder: requiresAdvanceOrder ?? true,
      advanceOrderDays: advanceOrderDays ?? 2,
      minimumQuantity: minimumQuantity ?? 1,
      isFeatured: isFeatured ?? false,
    });

    res.status(201).json({
      success: true,
      message: "Food item created successfully",
      food,
    });
  } catch (error) {
    console.error("Create food error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create food item",
    });
  }
};

// PUT /api/admin/foods/:foodId
export const updateFood = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { foodId } = req.params;

    const allowedFields = [
      "name",
      "category",
      "description",
      "preparationInfo",
      "price",
      "priceType",
      "image",
      "availability",
      "isActive",
      "isCustomerVisible",
      "requiresAdvanceOrder",
      "advanceOrderDays",
      "minimumQuantity",
      "isFeatured",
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
        message: "No valid fields provided for update",
      });
      return;
    }

    if (updates.category !== undefined && !["Main dishes", "Sweets"].includes(updates.category as string)) {
      res.status(400).json({ success: false, message: "Category must be Main dishes or Sweets." });
      return;
    }
    if (updates.priceType !== undefined && !["fixed", "quotation"].includes(updates.priceType as string)) {
      res.status(400).json({ success: false, message: "Price type must be fixed or quotation." });
      return;
    }
    if (updates.availability !== undefined && !["available", "weekends_only", "unavailable"].includes(updates.availability as string)) {
      res.status(400).json({ success: false, message: "Choose a valid availability setting." });
      return;
    }
    if (
      updates.price !== undefined &&
      (typeof updates.price !== "number" ||
        !Number.isFinite(updates.price) ||
        updates.price < 0)
    ) {
      res.status(400).json({
        success: false,
        message: "Please enter a valid price",
      });
      return;
    }

    if (
      updates.advanceOrderDays !== undefined &&
      (!Number.isInteger(updates.advanceOrderDays) ||
        (updates.advanceOrderDays as number) < 0)
    ) {
      res.status(400).json({
        success: false,
        message: "Advance order days must be a non-negative integer",
      });
      return;
    }

    if (
      updates.minimumQuantity !== undefined &&
      (!Number.isInteger(updates.minimumQuantity) ||
        (updates.minimumQuantity as number) < 1)
    ) {
      res.status(400).json({
        success: false,
        message: "Minimum quantity must be at least 1",
      });
      return;
    }

    const booleanFields = [
      "isActive",
      "isCustomerVisible",
      "requiresAdvanceOrder",
      "isFeatured",
    ];

    for (const field of booleanFields) {
      if (
        updates[field] !== undefined &&
        typeof updates[field] !== "boolean"
      ) {
        res.status(400).json({
          success: false,
          message: `${field} must be true or false`,
        });
        return;
      }
    }

    if (updates.image !== undefined) {
      if (typeof updates.image !== "string" || !updates.image.trim()) {
        res.status(400).json({ success: false, message: "A valid image path or URL is required." });
        return;
      }
      const image = updates.image as string;
      if (image.startsWith("data:")) {
        const match = image.match(/^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
        const bytes = match ? Buffer.from(match[1], "base64").byteLength : Infinity;
        if (!match || bytes > 2 * 1024 * 1024) {
          res.status(400).json({ success: false, message: "Upload a JPEG, PNG or WebP image up to 2 MB." });
          return;
        }
      }
    }
    if (updates.description !== undefined && (typeof updates.description !== "string" || updates.description.length > 2000)) {
      res.status(400).json({ success: false, message: "Description cannot exceed 2000 characters." });
      return;
    }
    if (updates.preparationInfo !== undefined && (typeof updates.preparationInfo !== "string" || updates.preparationInfo.length > 500)) {
      res.status(400).json({ success: false, message: "Preparation information cannot exceed 500 characters." });
      return;
    }

    const food = await Food.findOneAndUpdate(
      { foodId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!food) {
      res.status(404).json({
        success: false,
        message: "Food item not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Food item updated successfully",
      food,
    });
  } catch (error) {
    console.error("Update food error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update food item",
    });
  }
};

// PATCH /api/admin/foods/:foodId/availability
export const toggleFoodAvailability = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { foodId } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
      return;
    }

    const food = await Food.findOneAndUpdate(
      { foodId },
      { $set: { isActive } },
      { new: true, runValidators: true }
    );

    if (!food) {
      res.status(404).json({
        success: false,
        message: "Food item not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Food availability updated",
      food,
    });
  } catch (error) {
    console.error("Toggle food availability error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update food availability",
    });
  }
};

// DELETE /api/admin/foods/:foodId
export const deleteFood = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { foodId } = req.params;

    const food = await Food.findOneAndDelete({ foodId });

    if (!food) {
      res.status(404).json({
        success: false,
        message: "Food item not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Food item deleted successfully",
    });
  } catch (error) {
    console.error("Delete food error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete food item",
    });
  }
};
