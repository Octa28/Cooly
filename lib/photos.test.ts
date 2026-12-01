import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RECIPES } from "@/lib/data";
import { PHOTOS } from "@/lib/photos";

// Guards data/recipe-photos.json, which teammates edit by hand.
describe("recipe photos", () => {
  it("belong to real recipes, one each", () => {
    const ids = new Set(RECIPES.map((r) => r.id));
    for (const p of PHOTOS) expect(ids.has(p.recipeId), `unknown recipe "${p.recipeId}"`).toBe(true);
    expect(new Set(PHOTOS.map((p) => p.recipeId)).size).toBe(PHOTOS.length);
  });

  it("have a file in public/recipes/", () => {
    for (const p of PHOTOS) expect(existsSync(join(process.cwd(), "public", "recipes", p.file)), p.file).toBe(true);
  });

  it("say what they show, who took them and under which licence", () => {
    for (const p of PHOTOS) {
      expect(p.alt.trim(), `${p.recipeId}: alt`).not.toBe("");
      expect(p.credit.trim(), `${p.recipeId}: credit`).not.toBe("");
      expect(p.license.trim(), `${p.recipeId}: license`).not.toBe("");
    }
  });
});
