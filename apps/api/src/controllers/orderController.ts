
import { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";

import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

import {
  getShopRules,
  calculateBulkDiscount,
  getDeliveryMethod,
  isLocalDeliveryCity,
  parseWeightInGrams,
} from "../services/shopRulesService.js";

interface OrderRequestItem {
  productId: string;
  quantity: number;
}

interface CreateOrderBody {
  items: OrderRequestItem[];
  deliveryAddress: string;
  city: string;
  notes?: string;
}

interface AuthUser {
  id: string;
  role: "admin" | "customer";
}

// ============================================
// CREATE CUSTOMER ORDER
// POST /api/orders
// ============================================

export const createOrder = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authUser = res.locals.authUser as AuthUser | undefined;

    if (!authUser || authUser.role !== "customer") {
      res.status(403).json({
        success: false,
        message: "Only customers can place orders.",
      });
      return;
    }

    const body = req.body as CreateOrderBody;

    // Validate items
    if (!Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({
        success: false,
        message: "Please add at least one product.",
      });
      return;
    }

    if (body.items.length > 20) {
      res.status(400).json({
        success: false,
        message: "Too many different products in one order.",
      });
      return;
    }

    // Validate address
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
        message: "Order notes cannot exceed 1000 characters.",
      });
      return;
    }

    // Combine duplicate product IDs
    const quantityMap = new Map<string, number>();

    for (const item of body.items) {
      if (
        !item ||
        typeof item.productId !== "string" ||
        !item.productId.trim() ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 100
      ) {
        res.status(400).json({
          success: false,
          message: "One or more order items are invalid.",
        });
        return;
      }

      const productId = item.productId.trim();

      const newQuantity =
        (quantityMap.get(productId) || 0) + item.quantity;

      if (newQuantity > 100) {
        res.status(400).json({
          success: false,
          message: "Maximum quantity per product is 100.",
        });
        return;
      }

      quantityMap.set(productId, newQuantity);
    }

    // Read the latest shop rules saved by the admin
    const settings = await getShopRules();

    if (!settings.shopIsOpen) {
      res.status(503).json({ success: false, message: "The shop is currently closed and cannot accept orders." });
      return;
    }

    // Get authenticated customer details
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

    if (!customer.phone) {
      res.status(400).json({
        success: false,
        message: "Please update your phone number before ordering.",
      });
      return;
    }

    // Fetch trusted product details from MongoDB
    const productIds = [...quantityMap.keys()];

    const products = await Product.find({
      productId: { $in: productIds },
      isAvailable: true,
    });

    if (products.length !== productIds.length) {
      res.status(400).json({
        success: false,
        message: "One or more products are unavailable.",
      });
      return;
    }

    // Calculate order items using database prices
    const orderItems = products.map((product) => {
      const quantity = quantityMap.get(product.productId) || 0;
      const unitPrice = product.price;
      const itemSubtotal = unitPrice * quantity;

      return {
        productId: product.productId,
        image: product.image,
        productName: product.name,
        quantity,
        unit: product.weight,
        unitPrice,
        subtotal: itemSubtotal,
      };
    });

    const subtotal = Number(
      orderItems
        .reduce((total, item) => total + item.subtotal, 0)
        .toFixed(2)
    );

    // ========================================
    // DYNAMIC MINIMUM ORDER VALIDATION
    // ========================================

    const minimumOrderAmount = settings.minimumOrderAmount;

    if (subtotal < minimumOrderAmount) {
      res.status(400).json({
        success: false,
        message: `The minimum product order is ₹${minimumOrderAmount}.`,
        minimumOrder: minimumOrderAmount,
        currentSubtotal: subtotal,
        remainingAmount: Number(
          Math.max(0, minimumOrderAmount - subtotal).toFixed(2)
        ),
      });
      return;
    }

    // ========================================
    // DELIVERY METHOD
    // ========================================

    const localCities = settings.localDeliveryCities || [];

    const isLocalCity = isLocalDeliveryCity(
      body.city,
      localCities
    );

    const deliveryMethod = getDeliveryMethod(
      body.city,
      localCities
    );

    // ========================================
    // LOCAL MINIMUM WEIGHT VALIDATION
    // ========================================

    let totalWeightGrams = 0;

    if (isLocalCity) {
      for (const item of orderItems) {
        const productWeight = parseWeightInGrams(item.unit);

        if (productWeight === null) {
          res.status(400).json({
            success: false,
            message:
              "We could not verify the weight of one or more products. Please contact the shop.",
          });
          return;
        }

        totalWeightGrams += productWeight * item.quantity;
      }

      const minimumWeightGrams = settings.localMinimumWeightGrams;

      if (totalWeightGrams < minimumWeightGrams) {
        res.status(400).json({
          success: false,
          message: `Local delivery requires a minimum order weight of ${minimumWeightGrams}g.`,
          minimumWeightGrams,
          currentWeightGrams: totalWeightGrams,
          remainingWeightGrams: Math.max(
            0,
            minimumWeightGrams - totalWeightGrams
          ),
        });
        return;
      }
    }

    // ========================================
    // DYNAMIC BULK DISCOUNT
    // ========================================

    const discount = calculateBulkDiscount(subtotal, {
      bulkDiscountEnabled: settings.bulkDiscountEnabled,
      bulkDiscountThreshold: settings.bulkDiscountThreshold,
      bulkDiscountPercentage: settings.bulkDiscountPercentage,
    });

    const totalAmount = Number(
      (subtotal - discount).toFixed(2)
    );

    // Delivery charges are not included because they
    // must be confirmed separately by the shop/customer.
    const deliveryCharge = null;

    // ========================================
    // GENERATE ORDER NUMBER
    // ========================================

    const orderNumber =
      `AMF-${Date.now()}-${randomBytes(3)
        .toString("hex")
        .toUpperCase()}`;

    // ========================================
    // SAVE ORDER
    // ========================================

    const order = await Order.create({
      orderNumber,
      customerId: customer._id,
      orderType: "pickle",
      items: orderItems,
      subtotal,
      discount,
      totalAmount,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerEmail: customer.email,
      deliveryAddress: body.deliveryAddress.trim(),
      city: body.city.trim(),
      deliveryMethod,
      deliveryCharge,
      notes: body.notes?.trim(),
      status: "pending",
      paymentStatus: "pending",
      paymentHistory: [{ action: "order_received", status: "pending", amount: totalAmount, createdAt: new Date() }],
    });

    res.status(201).json({
      success: true,
      message: "Your order request has been created.",
      order: {
        orderNumber: order.orderNumber,
        items: order.items,
        subtotal: order.subtotal,
        discount: order.discount,
        totalAmount: order.totalAmount,
        deliveryMethod: order.deliveryMethod,
        deliveryCharge: order.deliveryCharge,
        status: order.status,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt,
      },
      pricing: {
        minimumOrderAmount,
        bulkDiscountEnabled: settings.bulkDiscountEnabled,
        bulkDiscountThreshold: settings.bulkDiscountThreshold,
        bulkDiscountPercentage: settings.bulkDiscountPercentage,
        discountApplied: discount > 0,
      },
      delivery: {
        isLocalCity,
        deliveryMethod,
        totalWeightGrams: isLocalCity
          ? totalWeightGrams
          : null,
        minimumWeightGrams: isLocalCity
          ? settings.localMinimumWeightGrams
          : null,
        customerPaysDelivery:
          isLocalCity
            ? settings.customerPaysLocalDelivery
            : settings.confirmCourierCharges,
        deliveryChargeConfirmed: false,
      },
    });
  } catch (error) {
    console.error("Create order error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create your order. Please try again.",
    });
  }
};

// ============================================
// GET CUSTOMER ORDER HISTORY
// GET /api/orders/my-orders
// ============================================

export const getMyOrders = async (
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

    const skip = (page - 1) * limit;

    // Retrieve only the logged-in customer's orders
    const [orders, totalOrders] = await Promise.all([
      Order.find({
        customerId: authUser.id,
      })
        .select(
          "orderNumber orderType items subtotal discount totalAmount customerName customerPhone deliveryMethod deliveryCharge deliveryAddress city status paymentStatus paymentHistory paymentSubmissions.status paymentSubmissions.submittedAt paymentSubmissions.verifiedAt paymentSubmissions.rejectionReason paymentSubmissions.screenshot.mimeType shipment deliveryConfirmation deliveryStatusHistory createdAt updatedAt"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Order.countDocuments({
        customerId: authUser.id,
      }),
    ]);

    res.status(200).json({
      success: true,
      message: "Order history retrieved successfully.",
      orders: orders.map((order) => ({
        ...order,
        shipment: order.shipment ? { method: order.shipment.method, providerName: order.shipment.providerName, status: order.shipment.status, courierCompany: order.shipment.courierCompany, trackingNumber: order.shipment.trackingNumber, trackingUrl: order.shipment.trackingUrl, dispatchDate: order.shipment.dispatchDate, estimatedDeliveryDate: order.shipment.estimatedDeliveryDate, deliveryContactNumber: order.shipment.deliveryContactNumber, deliveryInstructions: order.shipment.deliveryInstructions, dispatchedAt: order.shipment.dispatchedAt } : undefined,
        deliveryConfirmation: order.deliveryConfirmation ? { status: order.deliveryConfirmation.status, requestedAt: order.deliveryConfirmation.requestedAt, reviewedAt: order.deliveryConfirmation.reviewedAt } : undefined,
        paymentHistory: (order.paymentHistory || []).map(({ action, status, amount, createdAt }) => ({ action, status, amount, createdAt })),
        deliveryStatusHistory: (order.deliveryStatusHistory || []).map(({ status, createdAt }) => ({ status, createdAt })),
      })),
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalOrders / limit),
        totalOrders,
        limit,
      },
    });
  } catch (error) {
    console.error("Get customer orders error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your order history.",
    });
  }
};

// GET /api/orders/:orderId — return only the authenticated customer's order.
export const getMyOrderById = async (req: Request, res: Response): Promise<void> => {
  const authUser = res.locals.authUser as AuthUser | undefined;
  if (!authUser || authUser.role !== "customer") {
    res.status(403).json({ success: false, message: "Customer access required." });
    return;
  }
  if (!mongoose.isValidObjectId(req.params.orderId)) {
    res.status(400).json({ success: false, message: "Invalid order ID." });
    return;
  }
  const order = await Order.findOne({ _id: req.params.orderId, customerId: authUser.id })
    .select("orderNumber customerName customerPhone items subtotal discount totalAmount deliveryMethod deliveryCharge deliveryAddress city status paymentStatus paymentHistory paymentSubmissions.status paymentSubmissions.submittedAt paymentSubmissions.verifiedAt paymentSubmissions.rejectionReason paymentSubmissions.screenshot.mimeType shipment deliveryConfirmation deliveryStatusHistory createdAt updatedAt")
    .lean();
  if (!order) {
    res.status(404).json({ success: false, message: "Order not found." });
    return;
  }
  res.status(200).json({
    success: true,
    order: {
      ...order,
      shipment: order.shipment ? { method: order.shipment.method, providerName: order.shipment.providerName, status: order.shipment.status, courierCompany: order.shipment.courierCompany, trackingNumber: order.shipment.trackingNumber, trackingUrl: order.shipment.trackingUrl, dispatchDate: order.shipment.dispatchDate, estimatedDeliveryDate: order.shipment.estimatedDeliveryDate, deliveryContactNumber: order.shipment.deliveryContactNumber, deliveryInstructions: order.shipment.deliveryInstructions, dispatchedAt: order.shipment.dispatchedAt } : undefined,
      deliveryConfirmation: order.deliveryConfirmation ? { status: order.deliveryConfirmation.status, requestedAt: order.deliveryConfirmation.requestedAt, reviewedAt: order.deliveryConfirmation.reviewedAt } : undefined,
      paymentHistory: (order.paymentHistory || []).map(({ action, status, amount, createdAt }) => ({ action, status, amount, createdAt })),
      deliveryStatusHistory: (order.deliveryStatusHistory || []).map(({ status, createdAt }) => ({ status, createdAt })),
    },
  });
};

// Customer uploads are scoped to their authenticated account and never verify payment.
export const submitPaymentScreenshot = async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = res.locals.authUser as AuthUser | undefined;
    if (!authUser || authUser.role !== "customer") { res.status(403).json({ success: false, message: "Customer access required." }); return; }
    if (!mongoose.isValidObjectId(req.params.orderId)) { res.status(400).json({ success: false, message: "Invalid order." }); return; }
    const dataUrl = req.body?.screenshotDataUrl;
    const match = typeof dataUrl === "string" && dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
    if (!match) { res.status(400).json({ success: false, message: "Upload a JPG, PNG or WEBP image." }); return; }
    const data = Buffer.from(match[2], "base64");
    if (!data.length || data.length > 2 * 1024 * 1024) { res.status(400).json({ success: false, message: "Image must be no larger than 2 MB." }); return; }
    const valid = match[1] === "image/jpeg" ? data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff : match[1] === "image/png" ? data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) : data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP";
    if (!valid) { res.status(400).json({ success: false, message: "Image content does not match its file type." }); return; }
    const order = await Order.findOne({ _id: req.params.orderId, customerId: authUser.id });
    if (!order) { res.status(404).json({ success: false, message: "Order not found." }); return; }
    if (["paid", "refunded"].includes(order.paymentStatus)) { res.status(409).json({ success: false, message: "This order is already closed for payment updates." }); return; }
    if (order.paymentSubmissions[order.paymentSubmissions.length - 1]?.status === "submitted") { res.status(409).json({ success: false, message: "Your screenshot is already awaiting verification." }); return; }
    if (order.paymentSubmissions.length >= 10) { res.status(409).json({ success: false, message: "The maximum number of screenshot submissions has been reached." }); return; }
    order.paymentSubmissions.push({ submittedAt: new Date(), status: "submitted", screenshot: { mimeType: match[1] as "image/jpeg" | "image/png" | "image/webp", data, size: data.length } });
    order.paymentHistory.push({ action: "payment_screenshot_submitted", status: order.paymentStatus, amount: order.totalAmount, createdAt: new Date() });
    await order.save();
    res.status(201).json({ success: true, message: `Screenshot submitted ${String.fromCharCode(8211)} Awaiting verification.`, submittedAt: new Date().toISOString() });
  } catch (error) { console.error("Payment screenshot upload error:", error); res.status(500).json({ success: false, message: "Unable to submit the screenshot." }); }
};

export const requestDeliveryConfirmation = async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = res.locals.authUser as AuthUser | undefined;
    if (!authUser || authUser.role !== "customer") { res.status(403).json({ success: false, message: "Customer access required." }); return; }
    if (!mongoose.isValidObjectId(req.params.orderId)) { res.status(400).json({ success: false, message: "Invalid order." }); return; }
    const order = await Order.findOne({ _id: req.params.orderId, customerId: authUser.id });
    if (!order) { res.status(404).json({ success: false, message: "Order not found." }); return; }
    if (order.status !== "out_for_delivery") { res.status(409).json({ success: false, message: "Receipt can only be confirmed while the order is out for delivery." }); return; }
    if (order.deliveryConfirmation?.status === "pending") { res.status(409).json({ success: false, message: "Your delivery confirmation is already awaiting review." }); return; }
    if (order.deliveryConfirmation?.status === "confirmed") { res.status(409).json({ success: false, message: "This order is already marked delivered." }); return; }
    order.deliveryConfirmation = { status: "pending", requestedAt: new Date() };
    await order.save();
    res.status(201).json({ success: true, message: "Delivery confirmation sent for admin review.", deliveryConfirmation: order.deliveryConfirmation });
  } catch (error) { console.error("Delivery confirmation request error:", error); res.status(500).json({ success: false, message: "Unable to submit delivery confirmation." }); }
};

