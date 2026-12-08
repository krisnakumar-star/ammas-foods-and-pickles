
import { Request, Response } from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Order from "../models/Order.js";

// GET /api/admin/customers
export const getAllCustomers = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const search = String(req.query.search || "").trim();

    const filter: Record<string, unknown> = {
      role: "customer",
    };

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchRegex = new RegExp(escapedSearch, "i");

      filter.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
      ];
    }

    const [customers, total] = await Promise.all([
      User.find(filter)
        .select("name email phone isActive createdAt")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      customers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get customers error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch customers",
    });
  }
};

// GET /api/admin/customers/:customerId
export const getCustomerById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const customerId = String(req.params.customerId);

    if (!mongoose.isValidObjectId(customerId)) {
      res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
      return;
    }

    const customer = await User.findOne({
      _id: customerId,
      role: "customer",
    })
      .select("name email phone isActive createdAt")
      .lean();

    if (!customer) {
      res.status(404).json({
        success: false,
        message: "Customer not found",
      });
      return;
    }

    const [orders, orderCount, totalSpent] = await Promise.all([
      Order.find({ customerId })
        .sort({ createdAt: -1 })
        .limit(20)
        .select(
          "orderNumber orderType items subtotal discount totalAmount status paymentStatus createdAt"
        )
        .lean(),

      Order.countDocuments({ customerId }),

      Order.aggregate([
        {
          $match: {
            customerId: new mongoose.Types.ObjectId(String(customerId)),
            status: { $ne: "cancelled" },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalAmount" },
          },
        },
      ]),
    ]);

    res.status(200).json({
      success: true,
      customer,
      statistics: {
        totalOrders: orderCount,
        totalSpent: totalSpent[0]?.total || 0,
      },
      orders,
    });
  } catch (error) {
    console.error("Get customer details error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch customer details",
    });
  }
};

// PATCH /api/admin/customers/:customerId/status
export const updateCustomerStatus = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const customerId = String(req.params.customerId);
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(customerId)) {
      res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
      return;
    }

    if (typeof isActive !== "boolean") {
      res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
      return;
    }

    const customer = await User.findOneAndUpdate(
      {
        _id: customerId,
        role: "customer",
      },
      { $set: { isActive } },
      { new: true, runValidators: true }
    ).select("name email phone isActive");

    if (!customer) {
      res.status(404).json({
        success: false,
        message: "Customer not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Customer account ${isActive ? "activated" : "deactivated"} successfully`,
      customer,
    });
  } catch (error) {
    console.error("Update customer status error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update customer status",
    });
  }
};
