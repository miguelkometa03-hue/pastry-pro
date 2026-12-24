import bundled from "@/public/biblioteca.json";
import type { SavedFormula } from "@/types";
import { draftToFormula } from "@/utils/draftToFormula";

export interface LibraryRecipe {
  id: string;
  name: string;
  author: string;
  source?: string;
  country?: string;
  category: string;
  servings: number;
  info?: string;
  allergens: string[];
  ingredients: { shown: string; name: string; grams: number }[];
  steps: string[];
  tips: string[];
  eggFree?: string;
}

export const REPO = "https://github.com/miguelkometa03-hue/pastry-pro";
const REMOTE = "https://miguelkometa03-hue.github.io/pastry-pro/biblioteca.json";

export const BUNDLED = bundled as LibraryRecipe[];

const isRecipe = (r: LibraryRecipe) =>
  !!r && typeof r.id === "string" && typeof r.name === "string" && Array.isArray(r.ingredients) && Array.isArray(r.steps) && Array.isArray(r.allergens) && Array.isArray(r.tips);

/** Las recetas aprobadas se publican en la web, así llegan sin actualizar la app. */
export async function fetchLibrary(): Promise<LibraryRecipe[]> {
  try {
    const response = await fetch(REMOTE);
    const data = (await response.json()) as LibraryRecipe[];
    const valid = response.ok && Array.isArray(data) ? data.filter(isRecipe) : [];
    return valid.length ? valid : BUNDLED;
  } catch {
    return BUNDLED;
  }
}

export function libraryToFormula(r: LibraryRecipe): SavedFormula {
  const formula = draftToFormula({ name: r.name, ingredients: r.ingredients, steps: r.steps } as never);
  const total = formula.totalWeight;
  const notes = [r.tips.join("\n"), r.eggFree, r.source].filter(Boolean).join("\n");
  return {
    ...formula,
    area: "pasteleria",
    hydration: 0,
    description: [r.info, `Rinde ${r.servings}`].filter(Boolean).join(" · "),
    pieces: r.servings || 1,
    weightPerPiece: Math.round((total / (r.servings || 1)) * 10) / 10,
    allergens: r.allergens,
    notes,
    tags: [r.category],
  };
}
