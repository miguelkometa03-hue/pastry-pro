import { SavedFormula } from "@/types";

export const fileName = (name: string, ext: string) =>
  `${name.trim().replace(/[^\p{L}\p{N} _-]/gu, "").replace(/\s+/g, "-") || "receta"}.${ext}`;

export function serializeRecipe(formula: SavedFormula) {
  const { imageUrl: _imageUrl, ...recipe } = formula;
  return JSON.stringify({ app: "pastry-pro", version: 1, recipe }, null, 2);
}

const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : 0);
const list = (v: unknown): any[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);

/** Lee un archivo de receta. Solo copia los campos conocidos; devuelve null si no es válido. */
export function parseRecipe(text: string): SavedFormula | null {
  try {
    const data = JSON.parse(text);
    const r = data?.recipe;
    if (data?.app !== "pastry-pro" || !str(r?.name).trim() || !list(r.ingredients).length) return null;
    const now = new Date().toISOString();
    const id = `formula-${Date.now()}`;
    return {
      id,
      name: str(r.name).trim(),
      area: r.area === "pasteleria" ? "pasteleria" : "panaderia",
      description: str(r.description),
      notes: str(r.notes),
      allergens: Array.isArray(r.allergens) ? r.allergens.filter((a: unknown) => typeof a === "string") : [],
      ingredients: list(r.ingredients).map((i, n) => ({
        id: str(i.id) || `${id}-i${n}`,
        name: str(i.name),
        percentage: num(i.percentage),
        grams: num(i.grams),
        costPerKg: num(i.costPerKg),
        cost: num(i.cost),
        isFlour: i.isFlour === true,
        isLiquid: i.isLiquid === true,
      })),
      steps: list(r.steps).map((s, n) => ({
        id: str(s.id) || `${id}-s${n}`,
        description: str(s.description),
        comment: str(s.comment),
        duration: num(s.duration),
        temperature: num(s.temperature) || undefined,
      })),
      pieces: num(r.pieces),
      weightPerPiece: num(r.weightPerPiece),
      hydration: num(r.hydration),
      totalWeight: num(r.totalWeight),
      totalCost: num(r.totalCost),
      costPerUnit: num(r.costPerUnit),
      profitMargin: num(r.profitMargin) || 2.5,
      labor: num(r.labor),
      utilities: num(r.utilities),
      packaging: num(r.packaging),
      salePrice: num(r.salePrice),
      isFavorite: false,
      isPublic: false,
      tags: Array.isArray(r.tags) ? r.tags.filter((t: unknown) => typeof t === "string") : [],
      createdAt: now,
      updatedAt: now,
    } as SavedFormula;
  } catch {
    return null;
  }
}
