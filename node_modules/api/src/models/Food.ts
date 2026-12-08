
import mongoose, { Document, Schema } from "mongoose";

export type FoodAvailability =
  | "available"
  | "weekends_only"
  | "unavailable";
export type FoodCategory = "Main dishes" | "Sweets";
export type FoodPriceType = "fixed" | "quotation";

export interface IFood extends Document {
  foodId: string;
  name: string;
  category: FoodCategory;
  description: string;
  preparationInfo: string;
  price: number;
  priceType: FoodPriceType;
  image: string;
  availability: FoodAvailability;
  isActive: boolean;
  isCustomerVisible: boolean;
  requiresAdvanceOrder: boolean;
  advanceOrderDays: number;
  minimumQuantity: number;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const foodSchema = new Schema<IFood>(
  {
    foodId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      enum: ["Main dishes", "Sweets"],
      default: "Main dishes",
      index: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    preparationInfo: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    priceType: {
      type: String,
      enum: ["fixed", "quotation"],
      default: "fixed",
    },

    image: {
      type: String,
      required: true,
    },

    availability: {
      type: String,
      enum: ["available", "weekends_only", "unavailable"],
      default: "weekends_only",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isCustomerVisible: {
      type: Boolean,
      default: true,
      index: true,
    },

    requiresAdvanceOrder: {
      type: Boolean,
      default: true,
    },

    advanceOrderDays: {
      type: Number,
      default: 2,
      min: 0,
    },

    minimumQuantity: {
      type: Number,
      default: 1,
      min: 1,
    },

    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

foodSchema.index({ isActive: 1, availability: 1 });

const Food = mongoose.model<IFood>("Food", foodSchema);

export default Food;
