export type SpecialFoodCategory = "Main dishes" | "Sweets";
export type SpecialFoodPriceType = "fixed" | "quotation";

export interface SpecialFood {
  _id?: string;
  foodId: string;
  name: string;
  category: SpecialFoodCategory;
  description?: string;
  preparationInfo?: string;
  price: number;
  priceType: SpecialFoodPriceType;
  image?: string;
  availability: "available" | "weekends_only" | "unavailable";
  isActive: boolean;
  isCustomerVisible: boolean;
  advanceOrderDays: number;
  requiresAdvanceOrder: boolean;
  minimumQuantity: number;
  isFeatured?: boolean;
}
