// Convierte texto libre (pegado, de una web, una foto o un PDF) en un borrador de receta.
// Es una ayuda: el usuario revisa todo antes de guardar.

export interface DraftIngredient {
  name: string;
  grams: number;
  approx: boolean; // convertido desde tazas, cucharadas o unidades
}

export interface Draft {
  name: string;
  ingredients: DraftIngredient[];
  steps: string[];
}

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const INGREDIENT_HEADER = /^(ingredientes?|para (la|el|los|las) .{2,30}|masa|relleno|cobertura)\b.{0,20}:?$/;
const STEP_HEADER = /^(preparacion|procedimiento|elaboracion|instrucciones|pasos|proceso|metodo|modo de (preparacion|hacer))\b.{0,20}:?$/;

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };

const QTY = "(\\d+\\s+\\d+/\\d+|\\d+\\s*[½¼¾⅓⅔]|\\d+/\\d+|[½¼¾⅓⅔]|\\d+(?:[.,]\\d+)*)";
const UNIT =
  "(kilogramos?|kilos?|kgs?|miligramos?|mg|gramos?|grs?|g|mililitros?|ml|cc|litros?|lts?|l|libras?|lbs?|onzas?|oz|tazas?|tz|cucharaditas?|cditas?|cdtas?|cucharadas?|cdas?|cds?|pizcas?|unidades?|unidad|und?)";

function toNumber(raw: string): number {
  const text = raw.trim();
  const mixed = text.match(/^(\d+)\s*([½¼¾⅓⅔])$/);
  if (mixed) return Number(mixed[1]) + FRACTIONS[mixed[2]];
  if (FRACTIONS[text]) return FRACTIONS[text];
  const slash = text.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  if (slash) return Number(slash[1] ?? 0) + Number(slash[2]) / Number(slash[3]);
  // "1.000" o "1,000" son miles; "2,5" es decimal
  if (/^[1-9]\d{0,2}([.,]000)+$/.test(text) || /^[1-9]\d{0,2}(\.\d{3})+$/.test(text)) {
    return Number(text.replace(/[.,]/g, ""));
  }
  return Number(text.replace(",", "."));
}

// gramos por taza según el ingrediente
function cupGrams(name: string) {
  const n = plain(name);
  if (/harina|cacao|maicena/.test(n)) return 125;
  if (/azucar (impalpable|glas|en polvo)/.test(n)) return 120;
  if (/azucar/.test(n)) return 200;
  if (/mantequilla|margarina|manteca/.test(n)) return 227;
  if (/aceite/.test(n)) return 220;
  if (/avena|nuez|nueces|almendra|coco/.test(n)) return 100;
  if (/miel|glucosa|leche condensada/.test(n)) return 320;
  return 240;
}

function toGrams(qty: number, unit: string, name: string): { grams: number; approx: boolean } {
  const u = plain(unit);
  const exact = (f: number) => ({ grams: qty * f, approx: false });
  const approx = (f: number) => ({ grams: qty * f, approx: true });
  if (/^(kilogramos?|kilos?|kgs?)$/.test(u)) return exact(1000);
  if (/^(miligramos?|mg)$/.test(u)) return exact(0.001);
  if (/^(gramos?|grs?|g)$/.test(u)) return exact(1);
  if (/^(mililitros?|ml|cc)$/.test(u)) return exact(1);
  if (/^(litros?|lts?|l)$/.test(u)) return exact(1000);
  if (/^(libras?|lbs?)$/.test(u)) return approx(500);
  if (/^(onzas?|oz)$/.test(u)) return approx(28.35);
  if (/^(tazas?|tz)$/.test(u)) return approx(cupGrams(name));
  if (/^(cucharaditas?|cditas?|cdtas?)$/.test(u)) return approx(5);
  if (/^(cucharadas?|cdas?|cds?)$/.test(u)) return approx(15);
  if (/^pizcas?$/.test(u)) return approx(1);
  const n = plain(name);
  if (/yema/.test(n)) return approx(18);
  if (/clara/.test(n)) return approx(32);
  if (/huevo/.test(n)) return approx(50);
  return { grams: 0, approx: true };
}

const cleanName = (name: string) => {
  const text = name
    .replace(/\(.*?\)/g, "")
    .replace(/^\s*(de(l)?\s+)/i, "")
    .replace(/[.:;,\-–\s]+$/, "")
    .trim();
  return text ? text[0].toUpperCase() + text.slice(1) : "";
};

export function parseIngredient(line: string): DraftIngredient | null {
  const make = (qty: string, unit: string, name: string) => {
    const clean = cleanName(name);
    if (!clean || clean.length > 60 || !/\p{L}{2}/u.test(clean)) return null;
    const { grams, approx } = toGrams(toNumber(qty), unit, clean);
    return { name: clean, grams: Math.round(grams * 10) / 10, approx };
  };
  // "Harina 100%": porcentaje panadero sobre una base de 1000 g
  const pct = line.match(/^(.+?)[\s:.\-–]+(\d+(?:[.,]\d+)?)\s*%$/);
  if (pct) {
    const name = cleanName(pct[1]);
    return name ? { name, grams: Math.round(toNumber(pct[2]) * 100) / 10, approx: true } : null;
  }
  // "500 g de harina"
  let m = line.match(new RegExp(`^${QTY}\\s*${UNIT}(?![\\p{L}])\\.?\\s*(.+)$`, "iu"));
  if (m) return make(m[1], m[2], m[3]);
  // "Harina: 500 g"
  m = line.match(new RegExp(`^(.+?)[\\s:.\\-–]+${QTY}\\s*${UNIT}(?![\\p{L}])\\.?$`, "iu"));
  if (m) return make(m[2], m[3], m[1]);
  // "2 huevos"
  m = line.match(new RegExp(`^${QTY}\\s+(\\p{L}.{1,40})$`, "u"));
  if (m) return make(m[1], "unidad", m[2]);
  return null;
}

export function parseRecipeText(text: string): Draft {
  const draft: Draft = { name: "", ingredients: [], steps: [] };
  let section: "none" | "ingredients" | "steps" = "none";

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^\s*[•·▪‣*+\-–—]\s*/, "").replace(/\s+/g, " ").trim();
    if (!line) continue;
    const key = plain(line);
    if (STEP_HEADER.test(key)) { section = "steps"; continue; }
    if (INGREDIENT_HEADER.test(key)) { section = "ingredients"; continue; }

    const numbered = line.match(/^(?:paso\s*)?\d{1,2}\s*[.)]\s+(.+)$/i);
    if (section === "steps") {
      draft.steps.push(numbered ? numbered[1] : line);
      continue;
    }
    const ingredient = parseIngredient(line);
    if (ingredient) { draft.ingredients.push(ingredient); continue; }
    if (numbered) { draft.steps.push(numbered[1]); continue; }
    if (!draft.name && !draft.ingredients.length && line.length <= 60) {
      draft.name = line.replace(/^(receta( de)?|nombre)\s*:?\s*/i, "");
    } else if (section === "ingredients" && line.length <= 40) {
      draft.ingredients.push({ name: cleanName(line), grams: 0, approx: true });
    } else if (line.length > 25) {
      draft.steps.push(line);
    }
  }
  return draft;
}

const decode = (s: string) =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">");

const strip = (s: unknown) => decode(String(s ?? "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

/** Muchas webs de recetas publican sus datos en formato schema.org; si no, se usa el texto. */
export function textFromHtml(html: string): string {
  const scripts = html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, json] of scripts) {
    let data: any;
    try { data = JSON.parse(json.trim()); } catch { continue; }
    const queue: any[] = [data];
    while (queue.length) {
      const node = queue.shift();
      if (Array.isArray(node)) { queue.push(...node); continue; }
      if (!node || typeof node !== "object") continue;
      if (node["@graph"]) queue.push(node["@graph"]);
      if (!Array.isArray(node.recipeIngredient)) continue;
      const steps: string[] = [];
      const walk = (s: any) => {
        if (Array.isArray(s)) s.forEach(walk);
        else if (typeof s === "string") steps.push(strip(s));
        else if (s?.itemListElement) walk(s.itemListElement);
        else if (s?.text) steps.push(strip(s.text));
      };
      walk(node.recipeInstructions);
      return [strip(node.name), "Ingredientes", ...node.recipeIngredient.map(strip), "Preparación", ...steps].join("\n");
    }
  }
  return decode(
    html.replace(/<(script|style|nav|header|footer|svg)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/(p|li|h[1-6]|div|tr)>|<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  ).replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
}

/** Junta las líneas que están en la misma fila (cantidad en una columna, nombre en otra). */
export function joinRows(items: { text: string; x: number; y: number; h: number }[]): string {
  const rows: { y: number; h: number; parts: typeof items }[] = [];
  for (const item of [...items].sort((a, b) => a.y - b.y)) {
    const row = rows.find((r) => Math.abs(r.y - item.y) < Math.max(r.h, item.h) * 0.5);
    if (row) row.parts.push(item);
    else rows.push({ y: item.y, h: item.h, parts: [item] });
  }
  return rows.map((r) => r.parts.sort((a, b) => a.x - b.x).map((p) => p.text).join(" ")).join("\n");
}
