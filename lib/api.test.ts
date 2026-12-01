import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchRecipes, PAGE_SIZE, type RecommendQuery, recommendPage, SIMULATED_LATENCY_MS } from "@/lib/api";
import { STATUS_ORDER } from "@/lib/recommender/matching";
import { ANY_PRICE } from "@/lib/recommender/ranking";

const query: RecommendQuery = {
  fridge: { egg: 6, potato: 1000, onion: 3, "bell-pepper": 2 },
  staples: ["salt", "pepper", "oil"],
  constraints: { allergens: [], diet: null, equipment: null },
  sort: "recommended",
  range: ANY_PRICE,
  today: "2026-12-01",
};

describe("recommendPage", () => {
  it("returns one page at a time, and the pages add up to every match", () => {
    const first = recommendPage(query);
    expect(first.items).toHaveLength(PAGE_SIZE);
    const all = [];
    for (let offset = 0; offset < first.total; offset += PAGE_SIZE) all.push(...recommendPage(query, offset).items);
    expect(all).toHaveLength(first.total);
    expect(new Set(all.map((r) => r.match.recipe.id)).size).toBe(first.total);
  });

  it("pages follow the on-screen order: Ready to cook, then Missing a few, then Missing many", () => {
    const all = recommendPage(query, 0, 1000).items.map((r) => STATUS_ORDER.indexOf(r.match.status));
    expect(all).toEqual([...all].sort((a, b) => a - b));
  });

  it("counts every list, not just the current page", () => {
    const { counts, total } = recommendPage(query);
    expect(counts.ready + counts.few + counts.many).toBe(total);
  });
});

describe("fetchRecipes", () => {
  afterEach(() => vi.useRealTimers());

  it("answers after the simulated latency", async () => {
    vi.useFakeTimers();
    let done = false;
    const pending = fetchRecipes(query).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(SIMULATED_LATENCY_MS - 1);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(done).toBe(true);
  });
});
