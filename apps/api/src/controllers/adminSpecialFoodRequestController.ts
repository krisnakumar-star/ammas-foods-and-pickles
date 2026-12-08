
import { Request, Response } from "express";
import mongoose from "mongoose";

import SpecialFoodRequest from "../models/SpecialFoodRequest.js";

interface AuthUser {
  id: string;
  role: "admin" | "customer";
}

type RequestStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "cancelled"
  | "completed";

const allowedStatuses: RequestStatus[] = [
  "pending",
  "under_review",
  "approved",
  "rejected",
  "cancelled",
  "completed",
];

// Escape search text before using it in a MongoDB regular expression.
const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ============================================
// GET ALL SPECIAL FOOD REQUESTS
// GET /api/admin/special-food-requests
// ============================================

export const getAllSpecialFoodRequests = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authUser = res.locals.authUser as AuthUser | undefined;

    if (!authUser || authUser.role !== "admin") {
      res.status(403).json({
        success: false,
        message: "Admin access required.",
      });
      return;
    }

    const requestedPage = Number(req.query.page) || 1;
    const requestedLimit = Number(req.query.limit) || 10;

    const page = Math.max(1, Math.floor(requestedPage));
    const limit = Math.min(50, Math.max(1, Math.floor(requestedLimit)));

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const status =
      typeof req.query.status === "string"
        ? req.query.status
        : "";

    const filter: Record<string, unknown> = {};

    if (status && status !== "all") {
      if (!allowedStatuses.includes(status as RequestStatus)) {
        res.status(400).json({
          success: false,
          message: "Invalid request status.",
        });
        return;
      }

      filter.status = status;
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      const searchRegex = new RegExp(safeSearch, "i");

      filter.$or = [
        { requestNumber: searchRegex },
        { customerName: searchRegex },
        { customerEmail: searchRegex },
        { customerPhone: searchRegex },
      ];
    }

    const [requests, totalRequests] = await Promise.all([
      SpecialFoodRequest.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      SpecialFoodRequest.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: "Special food requests retrieved successfully.",
      requests,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalRequests / limit),
        totalRequests,
        limit,
      },
    });
  } catch (error) {
    console.error("Get all special food requests error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve special food requests.",
    });
  }
};

// ============================================
// GET SPECIAL FOOD REQUEST DETAILS
// GET /api/admin/special-food-requests/:requestId
// ============================================

export const getSpecialFoodRequestById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authUser = res.locals.authUser as AuthUser | undefined;

    if (!authUser || authUser.role !== "admin") {
      res.status(403).json({
        success: false,
        message: "Admin access required.",
      });
      return;
    }

    const { requestId } = req.params;

    if (!mongoose.isValidObjectId(requestId)) {
      res.status(400).json({
        success: false,
        message: "Invalid request ID.",
      });
      return;
    }

    const request = await SpecialFoodRequest.findById(requestId).lean();

    if (!request) {
      res.status(404).json({
        success: false,
        message: "Special food request not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Request details retrieved successfully.",
      request,
    });
  } catch (error) {
    console.error("Get special food request details error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve request details.",
    });
  }
};

// ============================================
// UPDATE SPECIAL FOOD REQUEST
// PATCH /api/admin/special-food-requests/:requestId
// ============================================

export const updateSpecialFoodRequest = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authUser = res.locals.authUser as AuthUser | undefined;

    if (!authUser || authUser.role !== "admin") {
      res.status(403).json({
        success: false,
        message: "Admin access required.",
      });
      return;
    }

    const { requestId } = req.params;

    if (!mongoose.isValidObjectId(requestId)) {
      res.status(400).json({
        success: false,
        message: "Invalid request ID.",
      });
      return;
    }

    const { status, confirmedTotalPrice, adminResponse } = req.body;

    if (
      status === undefined &&
      confirmedTotalPrice === undefined &&
      adminResponse === undefined
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide at least one field to update.",
      });
      return;
    }

    if (
      status !== undefined &&
      !allowedStatuses.includes(status as RequestStatus)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid request status.",
      });
      return;
    }

    if (
      confirmedTotalPrice !== undefined &&
      (typeof confirmedTotalPrice !== "number" ||
        !Number.isFinite(confirmedTotalPrice) ||
        confirmedTotalPrice < 0)
    ) {
      res.status(400).json({
        success: false,
        message: "Confirmed price must be a valid non-negative number.",
      });
      return;
    }

    if (
      adminResponse !== undefined &&
      (typeof adminResponse !== "string" ||
        adminResponse.trim().length > 1000)
    ) {
      res.status(400).json({
        success: false,
        message: "Admin response cannot exceed 1000 characters.",
      });
      return;
    }

    const specialFoodRequest =
      await SpecialFoodRequest.findById(requestId);

    if (!specialFoodRequest) {
      res.status(404).json({
        success: false,
        message: "Special food request not found.",
      });
      return;
    }

    const currentStatus = specialFoodRequest.status;
    const allowedTransitions: Record<RequestStatus, RequestStatus[]> = {
      pending: ["under_review", "approved", "rejected", "cancelled"],
      under_review: ["approved", "rejected", "cancelled"],
      approved: ["completed", "cancelled"],
      rejected: [],
      cancelled: [],
      completed: [],
    };
    if (status !== undefined && status !== currentStatus && !allowedTransitions[currentStatus].includes(status)) {
      res.status(409).json({ success: false, message: `Cannot change a ${currentStatus.replaceAll("_", " ")} request to ${status.replaceAll("_", " ")}.` });
      return;
    }

    // Approval requires a confirmed final price.
    if (
      status === "approved" &&
      confirmedTotalPrice === undefined &&
      specialFoodRequest.confirmedTotalPrice === undefined
    ) {
      res.status(400).json({
        success: false,
        message: "Enter the confirmed total price before approving this request.",
      });
      return;
    }

    // Apply supplied changes.
    if (status !== undefined) {
      if (status !== currentStatus) {
        specialFoodRequest.statusHistory.push({
          fromStatus: currentStatus,
          toStatus: status as RequestStatus,
          changedBy: new mongoose.Types.ObjectId(authUser.id),
          changedAt: new Date(),
          remarks: typeof adminResponse === "string" ? adminResponse.trim() : specialFoodRequest.adminResponse,
        });
      }
      specialFoodRequest.status = status as RequestStatus;
    }

    if (confirmedTotalPrice !== undefined) {
      specialFoodRequest.confirmedTotalPrice = confirmedTotalPrice;
    }

    if (adminResponse !== undefined) {
      specialFoodRequest.adminResponse = adminResponse.trim();
    }

    if (status === "approved" || status === "rejected" || status === "under_review" || status === "completed" || status === "cancelled") {
      specialFoodRequest.reviewedAt = new Date();
    }

    await specialFoodRequest.save();

    res.status(200).json({
      success: true,
      message: "Special food request updated successfully.",
      request: specialFoodRequest,
    });
  } catch (error) {
    console.error("Update special food request error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update special food request.",
    });
  }
};
