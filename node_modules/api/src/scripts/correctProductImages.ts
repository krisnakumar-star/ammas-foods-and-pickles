import mongoose from "mongoose";
import dotenv from "dotenv";

import connectDatabase from "../config/database.js";
import Product from "../models/Product.js";

dotenv.config();

const imageCorrections: Record<string, string> = {
  "mango-pickle": "/images/pickle-product-02.jpeg",
  "gongura-pickle": "/images/WhatsApp%20Image%202026-12-05%20at%207.53.05%20PM%20(1).jpeg",
  "lemon-pickle": "/images/lemon-pickle-poster.jpeg",
  "tomato-pickle": "/images/pickle-product-03.jpeg",
  "mixed-pickle": "/images/WhatsApp%20Image%202026-12-05%20at%207.53.03%20PM%20(1).jpeg",
};

const correctProductImages = async () => {
  try {
    await connectDatabase();
    for (const [productId, image] of Object.entries(imageCorrections)) {
      const result = await Product.updateOne({ productId }, { $set: { image } }, { runValidators: true });
      if (!result.matchedCount) console.warn(`No product found for ${productId}; no record was created.`);
    }
    console.log("Product image corrections completed. Product names, descriptions and prices were left unchanged.");
  } catch (error) {
    console.error("Product image correction failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

void correctProductImages();
