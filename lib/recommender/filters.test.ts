import { describe, expect, it } from "vitest";
import { DEFAULT_STAPLES, INGREDIENTS, INGREDIENTS_BY_ID, OFFERS, RECIPES, STORES } from "@/lib/data";
import { passesHardFilters, visibleIngredients } from "@/lib/recommender/filters";
import { ANY_PRICE, rank } from "@/lib/recommender/ranking";
import type { AllergenId, Constraints, Fridge } from "@/lib/types";

const NONE: Constraints = { allergens: [], diet: null, equipment: null };

// The full pipeline the UI uses: filters → matching → pricing → range → sort.
function shown(fridge: Fridge, constraints: Constraints) {
  const { ranked, outside } = rank({
    recipes: RECIPES, fridge, staples: DEFAULT_STAPLES, byId: INGREDIENTS_BY_ID, constraints,
    offers: OFFERS, stores: STORES, today: "2026-11-25", sort: "recommended", range: ANY_PRICE,
  });
  return [...ranked, ...outside].map((r) => r.match.recipe);
}
const ALL_ALLERGENS = [...new Set(INGREDIENTS.flatMap((i) => i.allergens))] as AllergenId[];

// A fridge holding everything, so every recipe that passes the filters is "ready".
const FULL_FRIDGE: Fridge = Object.fromEntries(INGREDIENTS.map((i) => [i.id, 1e6]));

describe("allergen exclusion (safety-relevant)", () => {
  it.each(ALL_ALLERGENS)("no list ever shows a recipe that needs %s", (allergen) => {
    const c: Constraints = { ...NONE, allergens: [allergen] };
    for (const fridge of [{}, FULL_FRIDGE]) {
      for (const recipe of shown(fridge, c)) {
        const offending = recipe.ingredients.filter(
          (item) => !item.optional && INGREDIENTS_BY_ID.get(item.id)!.allergens.includes(allergen),
        );
        expect(offending, `${recipe.id} contains ${allergen}`).toEqual([]);
      }
    }
  });

  it.each(ALL_ALLERGENS)("optional ingredients with %s are hidden from the recipe", (allergen) => {
    const c: Constraints = { ...NONE, allergens: [allergen] };
    for (const recipe of RECIPES.filter((r) => passesHardFilters(r, INGREDIENTS_BY_ID, c))) {
      const { shown } = visibleIngredients(recipe, INGREDIENTS_BY_ID, c);
      for (const item of shown) {
        expect(INGREDIENTS_BY_ID.get(item.id)!.allergens).not.toContain(allergen);
      }
    }
  });

  it("hides optional walnuts but keeps apple porridge for a tree-nut allergy", () => {
    const porridge = RECIPES.find((r) => r.id === "apple-cinnamon-porridge")!;
    const c: Constraints = { ...NONE, allergens: ["nuts"] };
    expect(passesHardFilters(porridge, INGREDIENTS_BY_ID, c)).toBe(true);
    const { shown, hiddenCount } = visibleIngredients(porridge, INGREDIENTS_BY_ID, c);
    expect(shown.map((i) => i.id)).not.toContain("walnuts");
    expect(hiddenCount).toBe(1);
  });
});

describe("diet and equipment filters", () => {
  it("vegan keeps only recipes tagged vegan", () => {
    const recipes = shown({}, { ...NONE, diet: "vegan" });
    expect(recipes.length).toBeGreaterThan(0);
    for (const r of recipes) expect(r.dietTags).toContain("vegan");
  });

  it("with no equipment, shows exactly the recipes that need none", () => {
    const ids = shown({}, { ...NONE, equipment: [] }).map((r) => r.id).sort();
    const expected = RECIPES.filter((r) => r.equipment.length === 0).map((r) => r.id).sort();
    expect(expected.length).toBeGreaterThan(0);
    expect(ids).toEqual(expected);
  });

  it("a stove-only kitchen never sees oven, microwave, blender or air-fryer recipes", () => {
    for (const r of shown({}, { ...NONE, equipment: ["stove"] })) {
      expect(r.equipment.every((e) => e === "stove"), r.id).toBe(true);
    }
  });
});
