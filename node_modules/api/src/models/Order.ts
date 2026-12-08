
import mongoose, { Document, Schema, Types } from "mongoose";

export type OrderStatus =
  | "pending"
  | "reviewed"
  | "awaiting_payment"
  | "confirmed"
  | "preparing"
  | "ready_for_dispatch"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type OrderType = "pickle" | "special_food";
export type PaymentStatus = "pending" | "under_review" | "instructions_sent" | "paid" | "rejected" | "refunded" | "unpaid" | "submitted";
export type DeliveryMethod = "rapido" | "porter" | "courier" | "other" | "pickup";

export interface IPaymentSubmission {
  utr?: string;
  amountPaid?: number;
  paymentDate?: Date;
  submittedAt: Date;
  status: "submitted" | "verified" | "rejected";
  rejectionReason?: string;
  verifiedBy?: Types.ObjectId;
  verifiedAt?: Date;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  screenshot?: {
    mimeType: "image/jpeg" | "image/png" | "image/webp";
    data: Buffer;
    size: number;
  };
}

export interface IOrderItem {
  productId?: string;
  image?: string;
  productName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  subtotal: number;
}

export interface IOrder extends Document {
  orderNumber: string;
  customerId: Types.ObjectId;
  orderType: OrderType;
  items: IOrderItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryAddress: string;
  city: string;
  deliveryMethod: DeliveryMethod;
  deliveryCharge: number | null;
  paymentSubmissions: IPaymentSubmission[];
  paymentHistory: Array<{ action: string; status?: string; amount?: number; note?: string; adminId?: Types.ObjectId; createdAt: Date; reference?: string; version?: number }>;
  deliveryReference?: string;
  shipment?: { method: "rapido" | "porter" | "courier" | "other"; providerName?: string; courierCompany?: string; trackingNumber?: string; trackingUrl?: string; status?: "ready_for_dispatch" | "shipped" | "out_for_delivery" | "delivered"; dispatchDate?: Date; estimatedDeliveryDate?: Date; deliveryContactNumber?: string; deliveryInstructions?: string; dispatchedBy?: Types.ObjectId; dispatchedAt?: Date };
  deliveryConfirmation?: { status: "none" | "pending" | "confirmed" | "not_confirmed"; requestedAt?: Date; reviewedAt?: Date; reviewedBy?: Types.ObjectId };
  deliveryStatusHistory: Array<{ status: string; adminId?: Types.ObjectId; createdAt: Date }>;
  adminNote?: string;
  notes?: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    productId: {
      type: String,
      trim: true,
    },
    image: { type: String, trim: true, maxlength: 500 },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unit: {
      type: String,
      required: true,
      trim: true,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const paymentSubmissionSchema = new Schema<IPaymentSubmission>(
  {
    utr: { type: String, trim: true, uppercase: true, minlength: 6, maxlength: 40 },
    amountPaid: { type: Number, min: 0 },
    paymentDate: Date,
    submittedAt: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: ["submitted", "verified", "rejected"], required: true, default: "submitted" },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User" },
    verifiedAt: Date,
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
    screenshot: {
      mimeType: { type: String, enum: ["image/jpeg", "image/png", "image/webp"] },
      data: { type: Buffer, select: false },
      size: { type: Number, min: 1, max: 2 * 1024 * 1024 },
    },
  },
  { _id: true }
);

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    customerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    orderType: {
      type: String,
      enum: ["pickle", "special_food"],
      required: true,
    },

    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items: IOrderItem[]) => items.length > 0,
        message: "An order must contain at least one item.",
      },
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    customerName: {
      type: String,
      required: true,
      trim: true,
    },

    customerPhone: {
      type: String,
      required: true,
      trim: true,
    },

    customerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    deliveryAddress: {
      type: String,
      required: true,
      trim: true,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    deliveryMethod: {
      type: String,
      enum: ["rapido", "porter", "courier", "other", "pickup"],
      required: true,
    },

    deliveryCharge: {
      type: Number,
      default: null,
      min: 0,
    },

    deliveryReference: { type: String, trim: true, maxlength: 200 },
    shipment: {
      method: { type: String, enum: ["rapido", "porter", "courier", "other"] },
      providerName: { type: String, trim: true, maxlength: 100 },
      courierCompany: { type: String, trim: true, maxlength: 100 },
      trackingNumber: { type: String, trim: true, maxlength: 120 },
      trackingUrl: { type: String, trim: true, maxlength: 500 },
      status: { type: String, enum: ["ready_for_dispatch", "shipped", "out_for_delivery", "delivered"] },
      dispatchDate: Date,
      estimatedDeliveryDate: Date,
      deliveryContactNumber: { type: String, trim: true, maxlength: 20 },
      deliveryInstructions: { type: String, trim: true, maxlength: 500 },
      dispatchedBy: { type: Schema.Types.ObjectId, ref: "User" },
      dispatchedAt: Date,
    },
    deliveryConfirmation: {
      status: { type: String, enum: ["none", "pending", "confirmed", "not_confirmed"], default: "none" },
      requestedAt: Date,
      reviewedAt: Date,
      reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    },
    deliveryStatusHistory: { type: [{ status: { type: String, required: true }, adminId: { type: Schema.Types.ObjectId, ref: "User" }, createdAt: { type: Date, default: Date.now } }], default: [] },
    adminNote: { type: String, trim: true, maxlength: 1000, select: false },
    paymentHistory: [{
      action: { type: String, required: true },
      status: String,
      amount: Number,
      note: { type: String, maxlength: 1000 },
      adminId: { type: Schema.Types.ObjectId, ref: "User" },
      createdAt: { type: Date, default: Date.now },
      reference: { type: String, trim: true, maxlength: 100 },
      version: { type: Number, min: 1 },
    }],

    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    status: {
      type: String,
      enum: [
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
      ],
      default: "pending",
      index: true,
    },

    paymentStatus: {
      type: String,
      // Keep legacy values readable until old orders are migrated; new flows never assign them.
      enum: ["pending", "under_review", "instructions_sent", "paid", "rejected", "refunded", "unpaid", "submitted"],
      default: "pending",
    },

    paymentSubmissions: {
      type: [paymentSubmissionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ customerId: 1, createdAt: -1 });
orderSchema.index({ "paymentSubmissions.utr": 1 }, { unique: true, sparse: true });

const Order = mongoose.model<IOrder>("Order", orderSchema);

export default Order;
