
import { Request, Response } from "express";
import Product from "../models/Product.js";

// ============================================
// PUBLIC CUSTOMER PRODUCT APIs
// ============================================

// GET /api/products
// Fetch all available products for customers
export const getPublicProducts = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const products = await Product.find({
      isAvailable: true,
    })
      .select(
        "productId name description category weight price image isAvailable isFeatured createdAt"
      )
      .sort({ isFeatured: -1, createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Get public products error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch products.",
    });
  }
};

// GET /api/products/:productId
// Fetch one available product
export const getPublicProductById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { productId } = req.params;

    if (!productId || typeof productId !== "string") {
      res.status(400).json({
        success: false,
        message: "A valid product ID is required.",
      });
      return;
    }

    const product = await Product.findOne({
      productId,
      isAvailable: true,
    })
      .select(
        "productId name description category weight price image isAvailable isFeatured createdAt"
      )
      .lean();

    if (!product) {
      res.status(404).json({
        success: false,
        message: "Product not found or currently unavailable.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("Get public product error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch this product.",
    });
  }
};

// ============================================
// ADMIN PRODUCT APIs
// ============================================

// GET /api/admin/products
// Fetch all products
export const getAllProducts = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Get products error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch products",
    });
  }
};

// POST /api/admin/products
// Create a product
export const createProduct = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      productId,
      name,
      description,
      weight,
      price,
      image,
      isAvailable,
      isFeatured,
    } = req.body;

    if (!productId || !name || !weight || price === undefined || !image) {
      res.status(400).json({
        success: false,
        message: "Please provide all required product details",
      });
      return;
    }

    if (
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number",
      });
      return;
    }

    const existingProduct = await Product.findOne({ productId });

    if (existingProduct) {
      res.status(409).json({
        success: false,
        message: "A product with this ID already exists",
      });
      return;
    }

    const product = await Product.create({
      productId,
      name,
      description: description || "",
      category: "pickle",
      weight,
      price,
      image,
      isAvailable: isAvailable ?? true,
      isFeatured: isFeatured ?? false,
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    console.error("Create product error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create product",
    });
  }
};

// PUT /api/admin/products/:productId
// Update a product
export const updateProduct = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { productId } = req.params;

    const allowedFields = [
      "name",
      "description",
      "weight",
      "price",
      "image",
      "isAvailable",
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

    if (
      updates.price !== undefined &&
      (typeof updates.price !== "number" ||
        !Number.isFinite(updates.price) ||
        updates.price < 0)
    ) {
      res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number",
      });
      return;
    }

    if (
      updates.isAvailable !== undefined &&
      typeof updates.isAvailable !== "boolean"
    ) {
      res.status(400).json({
        success: false,
        message: "isAvailable must be true or false",
      });
      return;
    }

    if (
      updates.isFeatured !== undefined &&
      typeof updates.isFeatured !== "boolean"
    ) {
      res.status(400).json({
        success: false,
        message: "isFeatured must be true or false",
      });
      return;
    }

    const product = await Product.findOneAndUpdate(
      { productId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!product) {
      res.status(404).json({
        success: false,
        message: "Product not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    console.error("Update product error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update product",
    });
  }
};

// PATCH /api/admin/products/:productId/availability
// Enable or disable a product
export const toggleProductAvailability = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { productId } = req.params;
    const { isAvailable } = req.body;

    if (typeof isAvailable !== "boolean") {
      res.status(400).json({
        success: false,
        message: "isAvailable must be true or false",
      });
      return;
    }

    const product = await Product.findOneAndUpdate(
      { productId },
      { $set: { isAvailable } },
      { new: true, runValidators: true }
    );

    if (!product) {
      res.status(404).json({
        success: false,
        message: "Product not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Product availability updated",
      product,
    });
  } catch (error) {
    console.error("Toggle availability error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update product availability",
    });
  }
};

// DELETE /api/admin/products/:productId
// Delete a product
export const deleteProduct = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { productId } = req.params;

    const product = await Product.findOneAndDelete({ productId });

    if (!product) {
      res.status(404).json({
        success: false,
        message: "Product not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Delete product error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete product",
    });
  }
};
