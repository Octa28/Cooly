import photosJson from "@/data/recipe-photos.json";

/** A photo of a dish, from data/recipe-photos.json. The file lives in public/recipes/. */
export interface RecipePhoto {
  recipeId: string;
  /** File name in public/recipes/, e.g. "shakshuka.webp". */
  file: string;
  /** What the photo shows, for screen readers on the recipe page (WCAG 1.1.1). */
  alt: string;
  /** Who took it: a teammate ("own photo") or the photographer. Shown under the photo. */
  credit: string;
  /** "Own photo", "Unsplash License", "CC BY 4.0"… */
  license: string;
  /** Where a licensed photo came from; null for the team's own photos. */
  sourceUrl: string | null;
}

export const PHOTOS = photosJson as RecipePhoto[];

/** The site's URL prefix ("/Cooly" on GitHub Pages, "" locally); plain <img> tags don't add it themselves. */
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const BY_RECIPE = new Map(PHOTOS.map((p) => [p.recipeId, p]));

/** The recipe's photo with a ready-to-use `src`, or null: recipes without one keep the text-only card (D-34). */
export function getPhoto(recipeId: string): (RecipePhoto & { src: string }) | null {
  const photo = BY_RECIPE.get(recipeId);
  return photo ? { ...photo, src: `${BASE_PATH}/recipes/${photo.file}` } : null;
}
