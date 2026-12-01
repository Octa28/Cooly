import { INGREDIENTS_BY_ID, OFFERS, RECIPES, STORES } from "@/lib/data";
import { STATUS_ORDER } from "@/lib/recommender/matching";
import { type PriceRange, rank, type Ranked, type SortKey } from "@/lib/recommender/ranking";
import type { Constraints, Fridge, Status } from "@/lib/types";

/** Everything the server needs to answer "what can I cook?". Becomes the JSON body of POST /api/recommend. */
export interface RecommendQuery {
  fridge: Fridge;
  staples: string[];
  constraints: Constraints;
  sort: SortKey;
  range: PriceRange;
  today: string;
}

/** One page of results, plus what the screen needs to describe all of them. */
export interface RecommendPage {
  /** Recipes in display order (Ready to cook, then Missing a few, then Missing many), from `offset`. */
  items: Ranked[];
  offset: number;
  /** How many recipes match in total, inside the price range. */
  total: number;
  /** Totals per list, for headings like "Ready to cook (3)". */
  counts: Record<Status, number>;
  /** Recipes outside the price range; few, so they come in one go behind their own button. */
  outside: Ranked[];
  /** Most expensive cost to finish: the price slider's top end. */
  maxCents: number;
}

/**
 * Pretend round trip to the server: what POST /api/recommend will do once it exists (CLAUDE.md 9.1).
 * Today the ranking runs in the browser; the delay stands in for the network and the database,
 * so the UI already handles loading states, paging and stale answers.
 */
export const SIMULATED_LATENCY_MS = 500;

/** Recipes per page; "Show more" asks for the next page (decision D-25). */
export const PAGE_SIZE = 5;

/** The answer without the delay, so tests and the API share one implementation. */
export function recommendPage(q: RecommendQuery, offset = 0, limit = PAGE_SIZE): RecommendPage {
  const { ranked, outside, maxCents } = rank({
    recipes: RECIPES,
    fridge: q.fridge,
    staples: new Set(q.staples),
    byId: INGREDIENTS_BY_ID,
    constraints: q.constraints,
    offers: OFFERS,
    stores: STORES,
    today: q.today,
    sort: q.sort,
    range: q.range,
  });
  // With an empty fridge everything is one "popular" list, so keep the ranking's own order.
  const fridgeEmpty = Object.keys(q.fridge).length === 0;
  const ordered = fridgeEmpty ? ranked : STATUS_ORDER.flatMap((s) => ranked.filter((r) => r.match.status === s));
  const counts = { ready: 0, few: 0, many: 0 };
  for (const r of ranked) counts[r.match.status]++;
  return { items: ordered.slice(offset, offset + limit), offset, total: ordered.length, counts, outside, maxCents };
}

export function fetchRecipes(q: RecommendQuery, offset = 0): Promise<RecommendPage> {
  return new Promise((resolve) => setTimeout(() => resolve(recommendPage(q, offset)), SIMULATED_LATENCY_MS));
}
