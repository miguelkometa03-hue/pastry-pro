export const ALLERGENS = [
  "Gluten", "Leche", "Huevo", "Soya", "Maní", "Frutos secos",
  "Ajonjolí", "Pescado", "Crustáceos", "Sulfitos",
];

// [alérgeno, palabras que lo sugieren, nombres que NO cuentan]
const RULES: [string, RegExp, RegExp?][] = [
  ["Gluten", /\b(trigo|centeno|cebada|avena|espelta|semola|malta|harina|salvado)\b/, /harina (de )?(arroz|maiz|yuca|almendras?|coco|garbanzo|quinoa|platano|soya)|sin gluten|trigo sarraceno/],
  ["Leche", /\b(leche|mantequilla|queso|crema|nata|yogur|yogurt|suero|lactosa|arequipe|cuajada|ricotta|mascarpone)\b/, /(leche|crema|mantequilla) de (coco|almendras?|soya|avena|arroz|mani|cacahuate)|cremor|crema pastelera vegetal/],
  ["Huevo", /\b(huevos?|yemas?|claras?|merengue|mayonesa)\b/],
  ["Soya", /\b(soya|soja|lecitina)\b/, /lecitina de girasol/],
  ["Maní", /\b(mani|cacahuates?|cacahuetes?)\b/],
  ["Frutos secos", /\b(almendras?|nuez|nueces|avellanas?|pistachos?|maranon|anacardos?|macadamia|praline|mazapan)\b/, /nuez moscada/],
  ["Ajonjolí", /\b(ajonjoli|sesamo|tahini)\b/],
  ["Pescado", /\b(pescado|atun|anchoas?|salmon|sardinas?)\b/],
  ["Crustáceos", /\b(camaron|camarones|gambas?|langostinos?|cangrejo)\b/],
  ["Sulfitos", /\b(sulfitos?|vino|uvas pasas|pasas|frutas confitadas)\b/],
];

/** Sugerencias según los nombres de los ingredientes. El usuario debe confirmarlas. */
export function suggestAllergens(names: string[]): string[] {
  const clean = names.map((n) => n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
  return RULES.filter(([, yes, no]) => clean.some((n) => yes.test(n) && !no?.test(n))).map(([a]) => a);
}
