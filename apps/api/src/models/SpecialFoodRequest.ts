
import mongoose, { Schema, Document, Types } from "mongoose";

export type SpecialFoodRequestStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "cancelled"
  | "completed";

export interface ISpecialFoodRequestStatusChange {
  fromStatus?: SpecialFoodRequestStatus;
  toStatus: SpecialFoodRequestStatus;
  changedBy?: Types.ObjectId;
  changedAt: Date;
  remarks?: string;
}

export interface ISpecialFoodRequestItem {
  foodId: string;
  foodName: string;
  quantity: number;
  unitPriceAtRequest: number;
  priceType?: "fixed" | "quotation";
}

export interface ISpecialFoodRequest extends Document {
  requestNumber: string;
  customerId: Types.ObjectId;
  items: ISpecialFoodRequestItem[];
  preferredDate: Date;
  deliveryAddress: string;
  city: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  notes?: string;
  status: SpecialFoodRequestStatus;
  confirmedTotalPrice?: number;
  adminResponse?: string;
  reviewedAt?: Date;
  statusHistory: ISpecialFoodRequestStatusChange[];
  createdAt: Date;
  updatedAt: Date;
}

const SpecialFoodRequestItemSchema =
  new Schema<ISpecialFoodRequestItem>(
    {
      foodId: {
        type: String,
        required: true,
        trim: true,
      },
      foodName: {
        type: String,
        required: true,
        trim: true,
      },
      quantity: {
        type: Number,
        required: true,
        min: 1,
      },
      unitPriceAtRequest: {
        type: Number,
        required: true,
        min: 0,
      },
      priceType: {
        type: String,
        enum: ["fixed", "quotation"],
        default: "fixed",
      },
    },
    { _id: false }
  );

const SpecialFoodRequestStatusChangeSchema = new Schema<ISpecialFoodRequestStatusChange>(
  {
    fromStatus: { type: String, enum: ["pending", "under_review", "approved", "rejected", "cancelled", "completed"] },
    toStatus: { type: String, enum: ["pending", "under_review", "approved", "rejected", "cancelled", "completed"], required: true },
    changedBy: { type: Schema.Types.ObjectId, ref: "User" },
    changedAt: { type: Date, required: true, default: Date.now },
    remarks: { type: String, trim: true, maxlength: 1000 },
  },
  { _id: false }
);

const SpecialFoodRequestSchema =
  new Schema<ISpecialFoodRequest>(
    {
      requestNumber: {
        type: String,
        required: true,
        unique: true,
        trim: true,
      },

      customerId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
      },

      items: {
        type: [SpecialFoodRequestItemSchema],
        required: true,
        validate: {
          validator: (items: ISpecialFoodRequestItem[]) =>
            items.length > 0 && items.length <= 20,
          message: "A request must contain between 1 and 20 food items.",
        },
      },

      preferredDate: {
        type: Date,
        required: true,
      },

      deliveryAddress: {
        type: String,
        required: true,
        trim: true,
        maxlength: 500,
      },

      city: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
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
        trim: true,
      },

      notes: {
        type: String,
        trim: true,
        maxlength: 1000,
      },

      status: {
        type: String,
        enum: [
          "pending",
          "under_review",
          "approved",
          "rejected",
          "cancelled",
          "completed",
        ],
        default: "pending",
        index: true,
      },

      confirmedTotalPrice: {
        type: Number,
        min: 0,
      },

      adminResponse: {
        type: String,
        trim: true,
        maxlength: 1000,
      },

      reviewedAt: {
        type: Date,
      },

      statusHistory: {
        type: [SpecialFoodRequestStatusChangeSchema],
        default: [],
      },
    },
    {
      timestamps: true,
    }
  );

SpecialFoodRequestSchema.index({
  customerId: 1,
  createdAt: -1,
});

SpecialFoodRequestSchema.index({
  status: 1,
  createdAt: -1,
});

const SpecialFoodRequest = mongoose.model<ISpecialFoodRequest>(
  "SpecialFoodRequest",
  SpecialFoodRequestSchema
);

export default SpecialFoodRequest;
