import bundled from "@/public/biblioteca.json";
import type { SavedFormula } from "@/types";
import { draftToFormula } from "@/utils/draftToFormula";
import { supabase } from "@/utils/cloud";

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

const REMOTE = "https://miguelkometa03-hue.github.io/pastry-pro/biblioteca.json";

export const BUNDLED = bundled as LibraryRecipe[];

const texts = (list: unknown) => Array.isArray(list) && list.every((t) => typeof t === "string");

const isRecipe = (r: LibraryRecipe) =>
  !!r && typeof r.id === "string" && typeof r.name === "string" && typeof r.author === "string" && typeof r.category === "string" &&
  texts(r.steps) && texts(r.tips) && texts(r.allergens) && Array.isArray(r.ingredients) &&
  r.ingredients.every((i) => !!i && typeof i.name === "string" && typeof i.shown === "string" && typeof i.grams === "number");

async function approved(): Promise<LibraryRecipe[]> {
  const { data } = await supabase.from("library_recipes").select("id,recipe").eq("status", "approved").order("created_at", { ascending: false }).limit(200);
  return (data ?? []).map((row) => ({ ...(row.recipe as LibraryRecipe), id: row.id as string })).filter(isRecipe);
}

async function published(): Promise<LibraryRecipe[]> {
  const response = await fetch(REMOTE);
  const data = (await response.json()) as LibraryRecipe[];
  const valid = response.ok && Array.isArray(data) ? data.filter(isRecipe) : [];
  return valid.length ? valid : BUNDLED;
}

/** Lista base (publicada en la web) más las recetas de usuarios ya aprobadas. */
export async function fetchLibrary(): Promise<LibraryRecipe[]> {
  const [base, extra] = await Promise.all([published().catch(() => BUNDLED), approved().catch(() => [])]);
  return [...base, ...extra];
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
