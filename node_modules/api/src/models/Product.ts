
import mongoose, { Document, Schema } from "mongoose";

export interface IProduct extends Document {
  productId: string;
  name: string;
  description: string;
  category: "pickle";
  weight: string;
  price: number;
  image: string;
  isAvailable: boolean;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    productId: {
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

    description: {
      type: String,
      default: "",
      trim: true,
    },

    category: {
      type: String,
      enum: ["pickle"],
      default: "pickle",
      required: true,
    },

    weight: {
      type: String,
      required: true,
      default: "250g",
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    image: {
      type: String,
      default: "",
    },

    isAvailable: {
      type: Boolean,
      default: true,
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

productSchema.index({ isAvailable: 1 });

const Product = mongoose.model<IProduct>(
  "Product",
  productSchema
);

export default Product;
