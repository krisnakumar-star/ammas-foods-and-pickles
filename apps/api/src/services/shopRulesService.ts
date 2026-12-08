
import ShopSettings from "../models/ShopSettings.js";

export const getShopRules = async () => {
  let settings = await ShopSettings.findOne();

  // Create default settings if none exist yet.
  if (!settings) {
    settings = await ShopSettings.create({});
  }

  return settings;
};

export const normalizeCity = (city: string): string =>
  city.trim().toLowerCase().replace(/\s+/g, " ");

export const parseWeightInGrams = (weight: string | number): number | null => {
  if (typeof weight === "number") {
    return Number.isFinite(weight) && weight > 0 ? weight : null;
  }
  if (typeof weight !== "string") return null;
  const match = weight.trim().toLowerCase().match(
    /^(\d+(?:\.\d+)?)\s*(g|gram|grams|kg|kilogram|kilograms)$/
  );
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0) return null;
  return match[2].startsWith("kg") || match[2].startsWith("kilo")
    ? value * 1000
    : value;
};

export const isLocalDeliveryCity = (
  city: string,
  localCities: string[]
): boolean => {
  const normalizedCity = normalizeCity(city);

  return localCities.some(
    (localCity) => normalizeCity(localCity) === normalizedCity
  );
};

export const calculateBulkDiscount = (
  subtotal: number,
  settings: {
    bulkDiscountEnabled: boolean;
    bulkDiscountThreshold: number;
    bulkDiscountPercentage: number;
  }
): number => {
  if (
    !settings.bulkDiscountEnabled ||
    subtotal <= settings.bulkDiscountThreshold
  ) {
    return 0;
  }

  return Number(
    ((subtotal * settings.bulkDiscountPercentage) / 100).toFixed(2)
  );
};

export const getDeliveryMethod = (
  city: string,
  localCities: string[]
): "rapido" | "courier" => {
  return isLocalDeliveryCity(city, localCities) ? "rapido" : "courier";
};
