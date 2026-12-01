import type { Ingredient, Unit } from "@/lib/types";

/** How much one tap on − or + changes an amount, per unit. */
export const QUANTITY_STEP: Record<Unit, number> = { g: 50, ml: 100, pcs: 1 };

/** Unit names for screen-reader labels: "Amount of pasta in grams". */
export const UNIT_WORD: Record<Unit, string> = { g: "grams", ml: "millilitres", pcs: "pieces" };

/** Reads a typed amount: "200", "1.5", "1,5". Null unless it is a number above 0. */
export function parseAmount(text: string): number | null {
  const t = text.trim();
  if (!/^\d+([.,]\d+)?$/.test(t)) return null;
  const n = Number(t.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** "200 g", "1.5 L", "2". Pieces have no unit; the ingredient name says what they are. */
export function formatAmount(quantity: number, ingredient: Pick<Ingredient, "unit">): string {
  const q = round(quantity);
  switch (ingredient.unit) {
    case "g":
      return q >= 1000 ? `${round(q / 1000)} kg` : `${q} g`;
    case "ml":
      return q >= 1000 ? `${round(q / 1000)} L` : `${q} ml`;
    case "pcs":
      return `${q}`;
  }
}

/** Read in full for screen readers (CLAUDE.md 12.1): "100 grams spinach", "2 eggs". */
export function spokenAmount(quantity: number, ingredient: Pick<Ingredient, "unit" | "name">): string {
  const q = round(quantity);
  const name = ingredient.name.toLowerCase();
  switch (ingredient.unit) {
    case "g":
      return `${q} ${q === 1 ? "gram" : "grams"} ${name}`;
    case "ml":
      return `${q} ${q === 1 ? "millilitre" : "millilitres"} ${name}`;
    case "pcs":
      return `${q} ${name}`;
  }
}

const EUR = new Intl.NumberFormat("en-NL", { style: "currency", currency: "EUR" });

/** "€2.40". Money is always integer cents in code (CLAUDE.md 9.2). */
export function formatEUR(cents: number): string {
  return EUR.format(cents / 100);
}

/** Reads what people type: "2.5", "2,50", "€ 3" → cents. Null when it isn't an amount. */
export function parseEuroInput(text: string): number | null {
  const cleaned = text.replace(/[€\s]/g, "").replace(",", ".");
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  return Math.round(parseFloat(cleaned) * 100);
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Lower-case, no accents, trimmed: for matching what people type. */
export function normalise(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}
