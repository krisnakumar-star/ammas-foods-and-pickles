
import mongoose from "mongoose";
import dotenv from "dotenv";

import connectDatabase from "../config/database.js";
import Product from "../models/Product.js";

dotenv.config();

const products = [
  {
    productId: "mango-pickle",
    name: "Mango Pickle",
    description:
      "Traditional homemade mango pickle prepared with authentic spices.",
    category: "pickle" as const,
    weight: "250g",
    price: 160,
    image: "/images/pickle-product-02.jpeg",
    isAvailable: true,
    isFeatured: true,
  },
  {
    productId: "gongura-pickle",
    name: "Gongura Pickle",
    description:
      "Authentic gongura pickle with a delicious traditional flavour.",
    category: "pickle" as const,
    weight: "250g",
    price: 160,
    image: "/images/WhatsApp%20Image%202026-12-05%20at%207.53.05%20PM%20(1).jpeg",
    isAvailable: true,
    isFeatured: true,
  },
  {
    productId: "lemon-pickle",
    name: "Lemon Pickle",
    description:
      "Homemade lemon pickle with a tangy and spicy traditional taste.",
    category: "pickle" as const,
    weight: "250g",
    price: 160,
    image: "/images/lemon-pickle-poster.jpeg",
    isAvailable: true,
    isFeatured: true,
  },
  {
    productId: "tomato-pickle",
    name: "Tomato Pickle",
    description:
      "Flavourful tomato pickle prepared using traditional ingredients.",
    category: "pickle" as const,
    weight: "250g",
    price: 160,
    image: "/images/pickle-product-03.jpeg",
    isAvailable: true,
    isFeatured: true,
  },
  {
    productId: "mixed-pickle",
    name: "Mixed Pickle (4 in 1)",
    description:
      "A delicious combination of four pickle varieties in one pack.",
    category: "pickle" as const,
    weight: "250g",
    price: 180,
    image: "/images/WhatsApp%20Image%202026-12-05%20at%207.53.03%20PM%20(1).jpeg",
    isAvailable: true,
    isFeatured: true,
  },
];

const seedProducts = async () => {
  try {
    await connectDatabase();

    for (const product of products) {
      await Product.updateOne(
        { productId: product.productId },
        { $set: product },
        { upsert: true, runValidators: true }
      );
    }

    console.log("Product seeding completed successfully.");
    console.log(`${products.length} products added or updated.`);
  } catch (error) {
    console.error("Product seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedProducts();
