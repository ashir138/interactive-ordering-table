// Pure nutrition and pricing calculations — no DB calls, no side effects.
// Works with the new MenuItem schema (basePrice, nullable nutrition fields).

import type { MenuItem, NutritionTotals } from "@/types";

export function computeTotals(items: MenuItem[]): NutritionTotals {
  const totals = items.reduce(
    (acc, item) => ({
      price: acc.price + (item.basePrice ?? 0),
      calories: acc.calories + (item.calories ?? 0),
      protein: acc.protein + (item.protein ?? 0),
      fats: acc.fats + (item.fats ?? 0),
      carbs: acc.carbs + (item.carbs ?? 0),
    }),
    { price: 0, calories: 0, protein: 0, fats: 0, carbs: 0 },
  );

  return {
    ...totals,
    price: Math.round(totals.price * 100) / 100,
  };
}

// Returns true if any item in the array has nutrition data populated.
export function hasNutritionData(items: MenuItem[]): boolean {
  return items.some((i) => i.calories != null);
}
