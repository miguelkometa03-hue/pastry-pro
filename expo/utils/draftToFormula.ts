import { SavedFormula } from "@/types";
import { calculateFormula, createDefaultIngredient } from "@/utils/formulaEngine";
import { Draft } from "@/utils/recipeParser";

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export const isFlourName = (name: string) => {
  const n = plain(name);
  return /harina|semola/.test(n) && !/harina (de )?(almendras?|coco)/.test(n);
};

const isLiquidName = (name: string) => {
  const n = plain(name);
  if (/polvo|condensada|chocolate|dulce de leche/.test(n)) return false;
  return /\b(agua|leche|huevos?|yemas?|claras?|jugo|zumo|crema de leche|nata|suero|cerveza|vino|ron|cafe espresso)\b/.test(n);
};

export function draftToFormula(draft: Draft): SavedFormula {
  const items = draft.ingredients.filter((i) => i.name.trim());
  const total = items.reduce((sum, i) => sum + i.grams, 0);
  const flour = items.filter((i) => isFlourName(i.name)).reduce((sum, i) => sum + i.grams, 0);
  const area = flour > 0 ? "panaderia" : "pasteleria";
  const base = flour || items.find((i) => i.grams > 0)?.grams || 1;

  const ingredients = items.map((i) => ({
    ...createDefaultIngredient(area),
    name: i.name.trim(),
    grams: i.grams,
    percentage: (i.grams / base) * 100,
    isFlour: isFlourName(i.name),
    isLiquid: isLiquidName(i.name),
  }));
  const result = calculateFormula(area, ingredients, 1, total);
  const id = `formula-${Date.now()}`;
  const now = new Date().toISOString();

  return {
    id,
    name: draft.name.trim() || "Receta importada",
    area,
    description: "",
    ingredients: ingredients.map((ing) => ({
      id: ing.id,
      name: ing.name,
      percentage: Math.round(ing.percentage * 100) / 100,
      grams: ing.grams,
      cost: 0,
      costPerKg: 0,
      isFlour: ing.isFlour,
      isLiquid: ing.isLiquid,
    })),
    steps: draft.steps
      .filter((s) => s.trim())
      .map((s, n) => ({ id: `${id}-s${n}`, description: s.trim(), duration: 0 })),
    pieces: 1,
    weightPerPiece: Math.round(total * 10) / 10,
    hydration: result.hydration,
    totalWeight: result.totalWeight,
    totalCost: 0,
    costPerUnit: 0,
    profitMargin: 2.5,
    isFavorite: false,
    isPublic: false,
    tags: [area],
    createdAt: now,
    updatedAt: now,
  };
}
