
import mongoose, { Document, Schema } from "mongoose";

export interface IShopSettings extends Document {
  shopName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  upiMobileNumber: string;
  address: string;

  minimumOrderAmount: number;

  bulkDiscountEnabled: boolean;
  bulkDiscountThreshold: number;
  bulkDiscountPercentage: number;

  royalProgramEnabled: boolean;
  royalCustomerLimit: number;
  royalDiscountMinimum: number;
  royalDiscountMaximum: number;

  localDeliveryCities: string[];
  localMinimumWeightGrams: number;
  localDeliveryMethod: "rapido";
  customerPaysLocalDelivery: boolean;

  outsideCityDeliveryMethod: "courier";
  confirmCourierCharges: boolean;

  shopIsOpen: boolean;
  weekendSpecialsEnabled: boolean;

  createdAt: Date;
  updatedAt: Date;
}

const shopSettingsSchema = new Schema<IShopSettings>(
  {
    shopName: {
      type: String,
      default: "Amma's Foods and Pickles",
      trim: true,
    },

    email: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },

    phone: {
      type: String,
      default: "",
      trim: true,
    },

    whatsappNumber: {
      type: String,
      default: "919440743111",
      trim: true,
    },

    upiMobileNumber: {
      type: String,
      default: "",
      trim: true,
    },

    address: {
      type: String,
      default: "",
      trim: true,
    },

    minimumOrderAmount: {
      type: Number,
      default: 500,
      min: 0,
    },

    bulkDiscountEnabled: {
      type: Boolean,
      default: true,
    },

    bulkDiscountThreshold: {
      type: Number,
      default: 600,
      min: 0,
    },

    bulkDiscountPercentage: {
      type: Number,
      default: 15,
      min: 0,
      max: 100,
    },

    royalProgramEnabled: {
      type: Boolean,
      default: true,
    },

    royalCustomerLimit: {
      type: Number,
      default: 50,
      min: 1,
    },

    royalDiscountMinimum: {
      type: Number,
      default: 5,
      min: 0,
      max: 100,
    },

    royalDiscountMaximum: {
      type: Number,
      default: 10,
      min: 0,
      max: 100,
    },

    localDeliveryCities: {
      type: [String],
      default: ["Hyderabad", "Secunderabad"],
    },

    localMinimumWeightGrams: {
      type: Number,
      default: 500,
      min: 1,
    },

    localDeliveryMethod: {
      type: String,
      enum: ["rapido"],
      default: "rapido",
    },

    customerPaysLocalDelivery: {
      type: Boolean,
      default: true,
    },

    outsideCityDeliveryMethod: {
      type: String,
      enum: ["courier"],
      default: "courier",
    },

    confirmCourierCharges: {
      type: Boolean,
      default: true,
    },

    shopIsOpen: {
      type: Boolean,
      default: true,
    },

    weekendSpecialsEnabled: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const ShopSettings = mongoose.model<IShopSettings>(
  "ShopSettings",
  shopSettingsSchema
);

export default ShopSettings;
