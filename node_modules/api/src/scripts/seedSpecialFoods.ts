import Food from "../models/Food.js";

const initialSpecialFoods = [
  { foodId: "veg-dum-biryani", name: "Veg Dum Biryani", category: "Main dishes" as const, description: "Fragrant dum-cooked rice layered with vegetables and traditional spices." },
  { foodId: "khichidi", name: "Khichidi", category: "Main dishes" as const, description: "A comforting homestyle preparation made for sharing." },
  { foodId: "pulihara", name: "Pulihara", category: "Main dishes" as const, description: "A tangy, aromatic rice preparation for family gatherings." },
  { foodId: "double-ka-meetha", name: "Double Ka Meetha", category: "Sweets" as const, description: "A Hyderabad favourite prepared for celebrations and special occasions." },
  { foodId: "carrot-halwa", name: "Carrot Halwa", category: "Sweets" as const, description: "A slow-cooked carrot dessert made for a festive table." },
  { foodId: "payasam", name: "Payasam", category: "Sweets" as const, description: "A traditional sweet dish prepared fresh for your occasion." },
];

/** Add the starter catalogue once while preserving any existing/admin-edited entries. */
export async function ensureInitialSpecialFoods(): Promise<void> {
  for (const item of initialSpecialFoods) {
    const namePattern = new RegExp(`^${item.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    const existing = await Food.findOne({
      $or: [{ foodId: item.foodId }, { name: namePattern }],
    }).lean();

    if (existing) {
      const missingFields: Record<string, unknown> = {};
      if (!existing.category) missingFields.category = item.category;
      if (existing.isCustomerVisible === undefined) missingFields.isCustomerVisible = true;
      if (existing.preparationInfo === undefined) missingFields.preparationInfo = "Prepared fresh for your requested date.";
      if (existing.priceType === undefined) missingFields.priceType = "fixed";
      if (Object.keys(missingFields).length) {
        await Food.updateOne({ _id: existing._id }, { $set: missingFields });
      }
      continue;
    }

    await Food.create({
      ...item,
      preparationInfo: "Prepared fresh for your requested date.",
      price: 0,
      priceType: "quotation",
      image: "/images/special-food-placeholder.svg",
      availability: "available",
      isActive: true,
      isCustomerVisible: true,
      requiresAdvanceOrder: true,
      advanceOrderDays: 2,
      minimumQuantity: 1,
      isFeatured: false,
    });
  }

  await Food.updateMany({ category: { $exists: false } }, { $set: { category: "Main dishes" } });
  await Food.updateMany({ preparationInfo: { $exists: false } }, { $set: { preparationInfo: "" } });
  await Food.updateMany({ priceType: { $exists: false } }, { $set: { priceType: "fixed" } });
  await Food.updateMany({ isCustomerVisible: { $exists: false } }, { $set: { isCustomerVisible: true } });
  await Food.updateMany({ isActive: { $exists: false } }, { $set: { isActive: true } });
  await Food.updateMany({ requiresAdvanceOrder: { $exists: false } }, { $set: { requiresAdvanceOrder: true } });
  await Food.updateMany({ advanceOrderDays: { $exists: false } }, { $set: { advanceOrderDays: 2 } });
  await Food.updateMany({ minimumQuantity: { $exists: false } }, { $set: { minimumQuantity: 1 } });
}
