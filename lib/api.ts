import { INGREDIENTS_BY_ID, OFFERS, RECIPES, STORES } from "@/lib/data";
import { type PriceRange, rank, type RankResult, type SortKey } from "@/lib/recommender/ranking";
import type { Constraints, Fridge } from "@/lib/types";

/** Everything the server needs to answer "what can I cook?". Becomes the JSON body of POST /api/recommend. */
export interface RecommendQuery {
  fridge: Fridge;
  staples: string[];
  constraints: Constraints;
  sort: SortKey;
  range: PriceRange;
  today: string;
}

/**
 * Pretend round trip to the server: what POST /api/recommend will do once it exists (CLAUDE.md 9.1).
 * Today the ranking runs in the browser; the delay stands in for the network and the database,
 * so the UI already handles a loading state and stale answers.
 */
export const SIMULATED_LATENCY_MS = 100;

export function fetchRecipes(q: RecommendQuery): Promise<RankResult> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(
        rank({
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
        }),
      );
    }, SIMULATED_LATENCY_MS);
  });
}
