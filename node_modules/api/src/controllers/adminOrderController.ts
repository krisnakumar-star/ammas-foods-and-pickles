
import { Request, Response } from "express";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";

import Order, {
  DeliveryMethod,
  OrderStatus,
} from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import { calculateBulkDiscount, getDeliveryMethod, getShopRules, isLocalDeliveryCity, parseWeightInGrams } from "../services/shopRulesService.js";

interface AuthUser {
  id: string;
  role: "admin" | "customer";
}

const allowedStatuses: OrderStatus[] = [
  "pending",
  "reviewed",
  "awaiting_payment",
  "confirmed",
  "preparing",
  "ready_for_dispatch",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const allowedDeliveryMethods: DeliveryMethod[] = ["rapido", "porter", "courier", "other", "pickup"];
const formatCurrency = (amount: number): string => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format(amount);

export const createAdminOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = res.locals.authUser as AuthUser | undefined;
    if (!authUser || authUser.role !== "admin") {
      res.status(403).json({ success: false, message: "Admin access required." });
      return;
    }

    const { customerEmail, items, city, deliveryAddress, notes } = req.body as {
      customerEmail?: string;
      items?: Array<{ productId?: string; quantity?: number }>;
      city?: string;
      deliveryAddress?: string;
      notes?: string;
    };
    if (!customerEmail || !Array.isArray(items) || items.length === 0 || items.length > 20 ||
      typeof city !== "string" || city.trim().length < 2 ||
      typeof deliveryAddress !== "string" || deliveryAddress.trim().length < 5) {
      res.status(400).json({ success: false, message: "Customer email, items, city and delivery address are required." });
      return;
    }
    const customer = await User.findOne({ email: customerEmail.trim().toLowerCase(), role: "customer", isActive: true });
    if (!customer) {
      res.status(404).json({ success: false, message: "No active customer account matches that email." });
      return;
    }
    if (!customer.phone) {
      res.status(400).json({ success: false, message: "The customer account must have a phone number before an order can be recorded." });
      return;
    }

    const quantities = new Map<string, number>();
    for (const item of items) {
      if (!item?.productId || !Number.isInteger(item.quantity) || item.quantity! < 1 || item.quantity! > 100) {
        res.status(400).json({ success: false, message: "Order items must include a product ID and quantity from 1 to 100." });
        return;
      }
      const quantity = (quantities.get(item.productId) || 0) + item.quantity!;
      if (quantity > 100) {
        res.status(400).json({ success: false, message: "Maximum quantity per product is 100." });
        return;
      }
      quantities.set(item.productId, quantity);
    }

    const products = await Product.find({ productId: { $in: [...quantities.keys()] }, isAvailable: true });
    if (products.length !== quantities.size) {
      res.status(400).json({ success: false, message: "One or more selected products are unavailable." });
      return;
    }
    const orderItems = products.map((product) => {
      const quantity = quantities.get(product.productId) || 0;
      const unitPrice = product.price;
      return { productId: product.productId, image: product.image, productName: product.name, quantity, unit: product.weight, unitPrice, subtotal: unitPrice * quantity };
    });
    const subtotal = Number(orderItems.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2));
    const settings = await getShopRules();
    if (subtotal < settings.minimumOrderAmount) {
      res.status(400).json({ success: false, message: `The minimum product order is ₹${settings.minimumOrderAmount}.` });
      return;
    }
    const discount = calculateBulkDiscount(subtotal, settings);
    const deliveryMethod = getDeliveryMethod(city, settings.localDeliveryCities);
    if (isLocalDeliveryCity(city, settings.localDeliveryCities)) {
      const totalWeightGrams = orderItems.reduce((total, item) => {
        const weight = parseWeightInGrams(item.unit);
        return weight === null ? Number.NaN : total + weight * item.quantity;
      }, 0);
      if (!Number.isFinite(totalWeightGrams)) {
        res.status(400).json({ success: false, message: "Could not verify product weight for local delivery." });
        return;
      }
      if (totalWeightGrams < settings.localMinimumWeightGrams) {
        res.status(400).json({
          success: false,
          message: `Local delivery requires a minimum order weight of ${settings.localMinimumWeightGrams}g.`,
          minimumWeightGrams: settings.localMinimumWeightGrams,
          currentWeightGrams: totalWeightGrams,
        });
        return;
      }
    }
    const order = await Order.create({
      orderNumber: `AMF-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`,
      customerId: customer._id,
      orderType: "pickle",
      items: orderItems,
      subtotal,
      discount,
      totalAmount: Number((subtotal - discount).toFixed(2)),
      customerName: customer.name,
      customerPhone: customer.phone,
      customerEmail: customer.email,
      city: city.trim(),
      deliveryAddress: deliveryAddress.trim(),
      deliveryMethod,
      deliveryCharge: null,
      notes: typeof notes === "string" ? notes.trim().slice(0, 1000) : undefined,
      status: "reviewed",
      paymentStatus: "pending",
      paymentHistory: [{ action: "order_received", status: "pending", amount: Number((subtotal - discount).toFixed(2)), adminId: new mongoose.Types.ObjectId(authUser.id), createdAt: new Date() }],
    });
    res.status(201).json({ success: true, message: "Order recorded for the customer.", order });
  } catch (error) {
    console.error("Create admin order error:", error);
    res.status(500).json({ success: false, message: "Unable to record this order." });
  }
};

// ============================================
// GET ALL ORDERS
// GET /api/admin/orders
// ============================================

export const getAllOrders = async (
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
    const limit = Math.min(
      50,
      Math.max(1, Math.floor(requestedLimit))
    );

    const skip = (page - 1) * limit;

    // Build MongoDB filter
    const filter: Record<string, unknown> = {};

    const paymentStatus = req.query.paymentStatus ? String(req.query.paymentStatus) : "";
    if (paymentStatus) {
      if (!["pending", "under_review", "instructions_sent", "paid", "rejected", "refunded"].includes(paymentStatus)) { res.status(400).json({ success: false, message: "Invalid payment status." }); return; }
      filter.paymentStatus = paymentStatus;
    }
    const createdAt: Record<string, Date> = {};
    for (const [key, bound] of [["from", "$gte"], ["to", "$lte"]] as const) {
      if (req.query[key]) { const date = new Date(String(req.query[key])); if (!Number.isFinite(date.getTime())) { res.status(400).json({ success: false, message: "Invalid date filter." }); return; } if (key === "to") date.setUTCHours(23, 59, 59, 999); createdAt[bound] = date; }
    }
    if (Object.keys(createdAt).length) filter.createdAt = createdAt;

    // Filter by order status
    if (req.query.status) {
      const status = String(req.query.status);

      if (!allowedStatuses.includes(status as OrderStatus)) {
        res.status(400).json({
          success: false,
          message: "Invalid order status.",
          allowedStatuses,
        });
        return;
      }

      filter.status = status;
    }

    // Search by order number, customer name, email or phone
    if (req.query.search) {
      const search = String(req.query.search).trim();

      if (search.length > 100) {
        res.status(400).json({
          success: false,
          message: "Search query is too long.",
        });
        return;
      }

      if (search) {
        // Escape regex special characters
        const escapedSearch = search.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        );

        const searchRegex = new RegExp(escapedSearch, "i");

        filter.$or = [
          { orderNumber: searchRegex },
          { customerName: searchRegex },
          { customerPhone: searchRegex },
        ];
      }
    }

    const includeSummary = req.query.includeSummary === "true";
    const [orders, totalOrders, totalOrderValue] = await Promise.all([
      Order.find(filter)
        .select("-paymentSubmissions.screenshot.data")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Order.countDocuments(filter),
      includeSummary
        ? Order.aggregate([
            { $match: filter },
            { $group: { _id: null, totalOrderValue: { $sum: "$totalAmount" } } },
          ]).then((rows) => Number(rows[0]?.totalOrderValue ?? 0))
        : Promise.resolve(undefined),
    ]);

    res.status(200).json({
      success: true,
      message: "Orders retrieved successfully.",
      orders,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalOrders / limit),
        totalOrders,
        limit,
        ...(totalOrderValue !== undefined ? { totalOrderValue } : {}),
      },
    });
  } catch (error) {
    console.error("Get all orders error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve orders.",
    });
  }
};

// ============================================
// GET SINGLE ORDER
// GET /api/admin/orders/:orderId
// ============================================

export const getOrderById = async (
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

    const { orderId } = req.params;

    if (!mongoose.isValidObjectId(orderId)) {
      res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
      return;
    }

    const order = await Order.findById(orderId)
      .select("-paymentSubmissions.screenshot.data +adminNote")
      .lean();

    if (!order) {
      res.status(404).json({
        success: false,
        message: "Order not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error("Get order details error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve order details.",
    });
  }
};

export const getPaymentScreenshot = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!mongoose.isValidObjectId(req.params.orderId)) { res.status(400).json({ success: false, message: "Invalid order ID." }); return; }
    const order = await Order.findById(req.params.orderId).select("+paymentSubmissions.screenshot.data");
    if (!order) { res.status(404).json({ success: false, message: "Order not found." }); return; }
    const submission = [...order.paymentSubmissions].reverse().find((entry) => entry.screenshot?.data);
    if (!submission?.screenshot?.data) { res.status(404).json({ success: false, message: "No payment screenshot has been uploaded." }); return; }
    res.setHeader("Content-Type", submission.screenshot.mimeType);
    res.setHeader("Content-Length", submission.screenshot.size);
    res.setHeader("Content-Disposition", "inline; filename=payment-screenshot");
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.status(200).send(submission.screenshot.data);
  } catch (error) { console.error("Get payment screenshot error:", error); res.status(500).json({ success: false, message: "Unable to retrieve the payment screenshot." }); }
};

export const getPaymentSummary = async (_req: Request, res: Response): Promise<void> => {
  try {
    const rows = await Order.aggregate([{ $group: { _id: "$paymentStatus", count: { $sum: 1 }, amount: { $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] } } } }]);
    const summary: Record<string, number> = { pending: 0, under_review: 0, instructions_sent: 0, paid: 0, rejected: 0, refunded: 0, collected: 0 };
    for (const row of rows) { if (row._id in summary) summary[row._id] = row.count; if (row._id === "paid") summary.collected = row.amount; }
    res.json({ success: true, summary });
  } catch (error) {
    console.error("Get payment summary error:", error);
    res.status(500).json({ success: false, message: "Unable to retrieve payment summary." });
  }
};

const mobilePattern = /^(?:\+?91)?[6-9]\d{9}$/;
export const getDeliveryConfirmations = async (_req: Request, res: Response): Promise<void> => {
  const orders = await Order.find({ "deliveryConfirmation.status": "pending" }).select("orderNumber customerName customerPhone deliveryAddress city totalAmount status deliveryConfirmation shipment").sort({ "deliveryConfirmation.requestedAt": 1 }).lean();
  res.json({ success: true, orders });
};

export const markOrderShipped = async (req: Request, res: Response): Promise<void> => {
  try {
    const auth = res.locals.authUser as AuthUser;
    if (!mongoose.isValidObjectId(req.params.orderId)) { res.status(400).json({ success: false, message: "Invalid order ID." }); return; }
    const order = await Order.findById(req.params.orderId);
    if (!order) { res.status(404).json({ success: false, message: "Order not found." }); return; }
    const { action = "save", method, providerName, courierCompany, trackingNumber, trackingUrl, dispatchDate, estimatedDeliveryDate, deliveryContactNumber, deliveryInstructions } = req.body || {};
    const allowedActions = ["save", "shipped", "out_for_delivery", "delivered"] as const;
    if (!allowedActions.includes(action)) { res.status(400).json({ success: false, message: "Choose a valid shipment action." }); return; }
    if (!["ready_for_dispatch", "shipped", "out_for_delivery", "delivered"].includes(order.status)) { res.status(409).json({ success: false, message: "The order must be ready for dispatch before shipment details can be saved." }); return; }
    if (!["rapido", "porter", "courier", "other"].includes(method)) { res.status(400).json({ success: false, message: "Choose Rapido, Porter, Courier or Other." }); return; }
    const normalizedProvider = typeof providerName === "string" ? providerName.trim() : "";
    const providerLabel = method === "courier" ? (typeof courierCompany === "string" ? courierCompany.trim() : normalizedProvider) : method === "other" ? normalizedProvider : method[0].toUpperCase() + method.slice(1);
    if ((method === "courier" || method === "other") && (!providerLabel || providerLabel.length > 100)) { res.status(400).json({ success: false, message: "Enter a delivery partner name (100 characters or fewer)." }); return; }
    if (typeof trackingNumber !== "string" || !trackingNumber.trim() || trackingNumber.trim().length > 120) { res.status(400).json({ success: false, message: "Enter the booking, delivery or consignment reference number." }); return; }
    if (trackingUrl && (typeof trackingUrl !== "string" || !/^https?:\/\//i.test(trackingUrl) || trackingUrl.length > 500)) { res.status(400).json({ success: false, message: "Tracking URL must begin with http:// or https://." }); return; }
    if (deliveryContactNumber && (typeof deliveryContactNumber !== "string" || deliveryContactNumber.length > 20 || !mobilePattern.test(deliveryContactNumber.replace(/[\s()-]/g, "")))) { res.status(400).json({ success: false, message: "Enter a valid delivery contact number." }); return; }
    if (deliveryInstructions !== undefined && (typeof deliveryInstructions !== "string" || deliveryInstructions.length > 500)) { res.status(400).json({ success: false, message: "Delivery instructions must be 500 characters or fewer." }); return; }
    const dispatch = dispatchDate ? new Date(dispatchDate) : undefined;
    if (dispatch && Number.isNaN(dispatch.getTime())) { res.status(400).json({ success: false, message: "Enter a valid dispatch date and time." }); return; }
    const estimated = estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : undefined;
    if (estimated && Number.isNaN(estimated.getTime())) { res.status(400).json({ success: false, message: "Enter a valid expected delivery date." }); return; }
    const adminId = new mongoose.Types.ObjectId(auth.id);
    const now = new Date();
    const nextStatus = action === "save" ? order.status : action;
    if (action === "shipped" && !["ready_for_dispatch", "shipped"].includes(order.status)) { res.status(409).json({ success: false, message: "An order can be marked shipped only from Ready for Dispatch." }); return; }
    if (action === "out_for_delivery" && !["shipped", "out_for_delivery"].includes(order.status)) { res.status(409).json({ success: false, message: "Mark the order as shipped before marking it Out for Delivery." }); return; }
    if (action === "delivered" && !["out_for_delivery", "delivered"].includes(order.status)) { res.status(409).json({ success: false, message: "Mark the order Out for Delivery before confirming delivery." }); return; }
    order.deliveryMethod = method;
    order.deliveryReference = trackingNumber.trim();
    order.shipment = { method, providerName: providerLabel || undefined, courierCompany: method === "courier" ? providerLabel : undefined, trackingNumber: trackingNumber.trim(), trackingUrl: trackingUrl?.trim() || undefined, status: nextStatus as "ready_for_dispatch" | "shipped" | "out_for_delivery" | "delivered", dispatchDate: dispatch || order.shipment?.dispatchDate, estimatedDeliveryDate: estimated, deliveryContactNumber: deliveryContactNumber?.trim() || undefined, deliveryInstructions: deliveryInstructions?.trim() || undefined, dispatchedBy: adminId, dispatchedAt: action === "shipped" ? order.shipment?.dispatchedAt || now : order.shipment?.dispatchedAt };
    if (action !== "save" && order.status !== nextStatus) {
      order.status = nextStatus;
      order.deliveryStatusHistory.push({ status: nextStatus, adminId, createdAt: now });
    }
    if (action === "delivered") order.deliveryConfirmation = { status: "confirmed", reviewedAt: now, reviewedBy: adminId };
    await order.save(); res.json({ success: true, order: await Order.findById(order._id).select("-paymentSubmissions.screenshot.data +adminNote") });
  } catch (error) { console.error("Mark shipped error:", error); res.status(500).json({ success: false, message: "Unable to save shipment details." }); }
};

export const reviewDeliveryConfirmation = async (req: Request, res: Response): Promise<void> => {
  const auth = res.locals.authUser as AuthUser;
  if (!mongoose.isValidObjectId(req.params.orderId)) { res.status(400).json({ success: false, message: "Invalid order ID." }); return; }
  const order = await Order.findById(req.params.orderId);
  if (!order) { res.status(404).json({ success: false, message: "Order not found." }); return; }
  if (order.deliveryConfirmation?.status !== "pending" || order.status !== "out_for_delivery") { res.status(409).json({ success: false, message: "There is no pending customer delivery confirmation." }); return; }
  const action = req.body?.action;
  if (!["confirm_delivered", "keep_out_for_delivery"].includes(action)) { res.status(400).json({ success: false, message: "Choose a valid confirmation action." }); return; }
  const adminId = new mongoose.Types.ObjectId(auth.id); const now = new Date();
  order.deliveryConfirmation = { ...order.deliveryConfirmation, status: action === "confirm_delivered" ? "confirmed" : "not_confirmed", reviewedAt: now, reviewedBy: adminId };
  if (action === "confirm_delivered") { order.status = "delivered"; if (order.shipment) order.shipment.status = "delivered"; order.deliveryStatusHistory.push({ status: "delivered", adminId, createdAt: now }); }
  await order.save(); res.json({ success: true, order });
};

export const generatePaymentInstructions = async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = res.locals.authUser as AuthUser;
    if (!mongoose.isValidObjectId(req.params.orderId)) { res.status(400).json({ success: false, message: "Invalid order ID." }); return; }
    const order = await Order.findById(req.params.orderId);
    if (!order) { res.status(404).json({ success: false, message: "Order not found." }); return; }

    const instructionActions = new Set(["payment_instructions_generated", "payment_instructions_updated", "payment_instructions_initiated", "payment_instructions_resent"]);
    const instructionHistory = order.paymentHistory.filter((event) => instructionActions.has(event.action));
    const hasPriorInstructions = instructionHistory.length > 0;
    if (hasPriorInstructions && req.body.preview !== true && req.body.confirmResend !== true) {
      res.status(409).json({ success: false, message: "Payment instructions were already generated. Confirm explicitly to resend." });
      return;
    }

    const phoneDigits = String(order.customerPhone || "").replace(/\D/g, "");
    const waPhone = /^\d{10}$/.test(phoneDigits) && /^[6-9]/.test(phoneDigits)
      ? `91${phoneDigits}`
      : /^91[6-9]\d{9}$/.test(phoneDigits) ? phoneDigits : "";
    if (!waPhone) { res.status(409).json({ success: false, message: "The customer's registered mobile number must be a valid Indian mobile number." }); return; }
    if (order.deliveryCharge === null || !Number.isFinite(order.deliveryCharge) || order.deliveryCharge < 0) { res.status(409).json({ success: false, message: "Confirm the delivery charges before generating payment instructions." }); return; }
    if (!["under_review", "pending", "instructions_sent", "rejected"].includes(order.paymentStatus)) { res.status(409).json({ success: false, message: "Payment instructions cannot be generated for this payment status." }); return; }

    const amountValues = [order.subtotal, order.discount, order.totalAmount, order.deliveryCharge];
    if (amountValues.some((amount) => !Number.isFinite(amount) || amount < 0) || !order.customerName?.trim() || !order.orderNumber || !Number.isFinite(new Date(order.createdAt).getTime()) || !Array.isArray(order.items) || order.items.length === 0) {
      res.status(409).json({ success: false, message: "This order is missing required payment details. Correct the order before preparing instructions." });
      return;
    }
    const calculatedTotal = Number((order.subtotal - order.discount + order.deliveryCharge).toFixed(2));
    if (Math.abs(calculatedTotal - order.totalAmount) > 0.01) {
      res.status(409).json({ success: false, message: "The payable amount is out of date. Save the delivery charges again before preparing instructions." });
      return;
    }
    for (const item of order.items) {
      if (!item.productName?.trim() || !Number.isInteger(item.quantity) || item.quantity < 1 || !Number.isFinite(item.unitPrice) || item.unitPrice < 0 || !Number.isFinite(item.subtotal) || item.subtotal < 0 || Math.abs(Number((item.unitPrice * item.quantity).toFixed(2)) - item.subtotal) > 0.01) {
        res.status(409).json({ success: false, message: "An order item is missing a valid name, quantity, or price." });
        return;
      }
    }
    const itemsSubtotal = Number(order.items.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2));
    if (Math.abs(itemsSubtotal - order.subtotal) > 0.01) {
      res.status(409).json({ success: false, message: "The order subtotal does not match its items. Correct the order before preparing instructions." });
      return;
    }

    const settings = await getShopRules();
    const upiDigits = String(settings.upiMobileNumber || "").replace(/\D/g, "");
    const upi = /^\d{10}$/.test(upiDigits) && /^[6-9]/.test(upiDigits)
      ? `+91 ${upiDigits}`
      : /^91[6-9]\d{9}$/.test(upiDigits) ? `+${upiDigits}` : "";
    if (!upi) { res.status(409).json({ success: false, message: "Configure a valid shop UPI mobile number in Shop Settings." }); return; }

    const nextVersion = instructionHistory.reduce((current, event, index) => Math.max(current, event.version ?? index + 1), 0) + 1;
    const dateLabel = new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
    const deliveryPartner = order.shipment?.courierCompany?.trim() || ({ rapido: "Rapido", porter: "Porter", courier: "Courier", other: "Other / Manual", pickup: "Customer pickup" } as const)[order.deliveryMethod];
    const shopName = settings.shopName?.trim() || "Amma's Foods and Pickles";
    const message = [
      `Hello ${order.customerName.trim()},`, "", `Thank you for ordering from ${shopName}!`, "Your order is ready for payment.",
      "", "ORDER DETAILS", `Order Reference: ${order.orderNumber}`, `Order Date: ${dateLabel}`, `Customer mobile: ${order.customerPhone}`,
      ...order.items.map((item) => `${item.productName.trim()} – ${item.quantity} × ${formatCurrency(item.unitPrice)}${item.unit?.trim() ? ` / ${item.unit.trim()}` : ""} = ${formatCurrency(item.subtotal)}`),
      "", `Subtotal: ${formatCurrency(order.subtotal)}`, `Discount: ${formatCurrency(order.discount)}`, ...(deliveryPartner ? [`Delivery partner: ${deliveryPartner}`] : []), `Delivery Charges: ${formatCurrency(order.deliveryCharge)}`,
      "", `TOTAL PAYABLE: ${formatCurrency(order.totalAmount)}`, "", "PAYMENT DETAILS", "Please complete payment using the UPI mobile number below:", upi,
      "", "After completing payment, please send your payment confirmation screenshot here on WhatsApp for verification. We will verify your payment before proceeding with your order.",
      "", `Thank you for choosing ${shopName}!`, "Made with Love ❤️",
    ].join("\n");
    const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
    if (req.body.preview === true) { res.json({ success: true, message, waUrl, version: nextVersion, amount: order.totalAmount }); return; }

    order.paymentStatus = "instructions_sent";
    order.status = "awaiting_payment";
    order.paymentHistory.push({ action: hasPriorInstructions ? "payment_instructions_resent" : "payment_instructions_initiated", status: "instructions_sent", amount: order.totalAmount, reference: order.orderNumber, version: nextVersion, adminId: new mongoose.Types.ObjectId(authUser.id), createdAt: new Date() });
    await order.save();
    res.json({ success: true, waUrl, message, version: nextVersion, order });
  } catch (error) {
    console.error("Generate payment instructions error:", error);
    res.status(500).json({ success: false, message: "Unable to prepare payment instructions." });
  }
};

// ============================================
// UPDATE ORDER
// PATCH /api/admin/orders/:orderId
// ============================================

export const updateOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = res.locals.authUser as AuthUser | undefined;
    if (!authUser || authUser.role !== "admin") { res.status(403).json({ success: false, message: "Admin access required." }); return; }
    if (!mongoose.isValidObjectId(req.params.orderId)) { res.status(400).json({ success: false, message: "Invalid order ID." }); return; }
    const order = await Order.findById(req.params.orderId);
    if (!order) { res.status(404).json({ success: false, message: "Order not found." }); return; }
    const { status, deliveryCharge, deliveryMethod, paymentStatus, paymentRejectionReason, verifiedAmount, adminNote, deliveryReference, refundNote } = req.body;
    if (status !== undefined) {
      if (typeof status !== "string" || !allowedStatuses.includes(status as OrderStatus)) { res.status(400).json({ success: false, message: "Invalid order status." }); return; }
      if (status === "shipped" || status === "out_for_delivery" || status === "delivered") { res.status(409).json({ success: false, message: "Use Shipment Management to update this delivery status." }); return; }
      order.status = status as OrderStatus;
      order.deliveryStatusHistory.push({ status, adminId: new mongoose.Types.ObjectId(authUser.id), createdAt: new Date() });
    }
    if (deliveryCharge !== undefined) {
      if (deliveryCharge !== null && (typeof deliveryCharge !== "number" || !Number.isFinite(deliveryCharge) || deliveryCharge < 0 || deliveryCharge > 100000)) { res.status(400).json({ success: false, message: "Delivery charge must be a valid non-negative amount." }); return; }
      if (order.paymentStatus === "paid" || order.paymentStatus === "refunded") { res.status(409).json({ success: false, message: "A verified or refunded order cannot have its charges changed." }); return; }
      const chargeChanged = deliveryCharge !== order.deliveryCharge;
      order.deliveryCharge = deliveryCharge;
      order.totalAmount = Number((order.subtotal - order.discount + (deliveryCharge ?? 0)).toFixed(2));
      if (chargeChanged) order.paymentHistory.push({ action: "delivery_charges_updated", amount: order.totalAmount, adminId: new mongoose.Types.ObjectId(authUser.id), createdAt: new Date() });
      if (chargeChanged && order.paymentStatus === "instructions_sent") {
        order.paymentStatus = "pending";
        order.paymentHistory.push({ action: "payment_instructions_outdated", status: "pending", amount: order.totalAmount, adminId: new mongoose.Types.ObjectId(authUser.id), createdAt: new Date() });
      }
    }
    if (deliveryMethod !== undefined) {
      if (typeof deliveryMethod !== "string" || !allowedDeliveryMethods.includes(deliveryMethod as DeliveryMethod) || deliveryMethod === "pickup") { res.status(400).json({ success: false, message: "Choose Rapido, Porter, Courier or Other / Manual." }); return; }
      if (order.deliveryMethod !== deliveryMethod && order.paymentStatus === "instructions_sent") {
        order.paymentStatus = "pending";
        order.paymentHistory.push({ action: "payment_instructions_outdated", status: "pending", amount: order.totalAmount, adminId: new mongoose.Types.ObjectId(authUser.id), createdAt: new Date() });
      }
      order.deliveryMethod = deliveryMethod as DeliveryMethod;
    }
    if (deliveryReference !== undefined) order.deliveryReference = String(deliveryReference).slice(0, 200);
    if (adminNote !== undefined) order.adminNote = String(adminNote).slice(0, 1000);
    if (paymentStatus !== undefined) {
      const allowed = ["pending", "under_review", "instructions_sent", "paid", "rejected", "refunded"];
      if (typeof paymentStatus !== "string" || !allowed.includes(paymentStatus)) { res.status(400).json({ success: false, message: "Invalid payment status." }); return; }
      const amount = Number(verifiedAmount);
      if (paymentStatus === "paid" && (!Number.isFinite(amount) || Math.abs(amount - order.totalAmount) > 0.01)) { res.status(400).json({ success: false, message: "Enter the verified amount matching the current payable amount." }); return; }
      const note = paymentStatus === "rejected" ? String(paymentRejectionReason || "").trim() : paymentStatus === "refunded" ? String(refundNote || "").trim() : String(adminNote || "").trim();
      if (["rejected", "refunded"].includes(paymentStatus) && note.length < 3) { res.status(400).json({ success: false, message: "An explanation is required." }); return; }
      if (paymentStatus === "refunded" && order.paymentStatus !== "paid") { res.status(409).json({ success: false, message: "Only a verified payment can be refunded." }); return; }
      if (paymentStatus === "pending" && order.paymentStatus === "refunded") { res.status(409).json({ success: false, message: "A refunded payment cannot be reset to pending." }); return; }
      if (paymentStatus === "paid" && order.paymentStatus === "refunded") { res.status(409).json({ success: false, message: "A refunded payment cannot be verified." }); return; }
      const latestSubmission = order.paymentSubmissions[order.paymentSubmissions.length - 1];
      if (paymentStatus === "paid" && latestSubmission?.status === "submitted") {
        latestSubmission.status = "verified";
        latestSubmission.verifiedBy = new mongoose.Types.ObjectId(authUser.id);
        latestSubmission.verifiedAt = new Date();
        latestSubmission.reviewedBy = new mongoose.Types.ObjectId(authUser.id);
        latestSubmission.reviewedAt = new Date();
      }
      if (paymentStatus === "rejected" && latestSubmission?.status === "submitted") {
        latestSubmission.status = "rejected";
        latestSubmission.rejectionReason = note;
        latestSubmission.reviewedBy = new mongoose.Types.ObjectId(authUser.id);
        latestSubmission.reviewedAt = new Date();
      }
      order.paymentStatus = paymentStatus as typeof order.paymentStatus;
      order.paymentHistory.push({ action: paymentStatus, status: paymentStatus, amount: paymentStatus === "paid" ? amount : order.totalAmount, note, adminId: new mongoose.Types.ObjectId(authUser.id), createdAt: new Date() });
    }
    if (status !== undefined && paymentStatus === undefined) order.paymentHistory.push({ action: "order_status_updated", status, adminId: new mongoose.Types.ObjectId(authUser.id), createdAt: new Date() });
    await order.save();
    res.status(200).json({ success: true, message: "Order updated successfully.", order: await Order.findById(order._id).select("-paymentSubmissions.screenshot.data +adminNote") });
  } catch (error) { console.error("Update order error:", error); res.status(500).json({ success: false, message: "Unable to update order." }); }
};
