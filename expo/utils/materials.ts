import type { ProductionPlanItem, SavedFormula } from "@/types";

export const todayKey = (d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export interface Need {
  key: string;
  name: string;
  grams: number;
}

// Gramos de cada ingrediente para las producciones dadas
export function ingredientNeeds(items: ProductionPlanItem[], formulas: SavedFormula[]): Need[] {
  const needs = new Map<string, Need>();
  for (const item of items) {
    const formula = formulas.find((f) => f.id === item.formulaId);
    if (!formula || !(formula.totalWeight > 0)) continue;
    const factor = item.totalWeight / formula.totalWeight;
    for (const ing of formula.ingredients) {
      const key = ing.name.trim().toLowerCase();
      if (!key) continue;
      const need = needs.get(key) ?? { key, name: ing.name.trim(), grams: 0 };
      need.grams += ing.grams * factor;
      needs.set(key, need);
    }
  }
  return [...needs.values()].sort((a, b) => b.grams - a.grams);
}
