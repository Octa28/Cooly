# Data notes

## What's in `data/` (2026-11-25)

- `ingredients.json`: 45 ingredients, with canonical unit, default pack amount, EU allergens and animal source.
- `recipes.json`: 19 recipes for 2 servings, with quantities, steps, equipment and diet tags.
- `staples.json`: salt, pepper and oil.
- `stores.json` and `offers.json`: two stores and their example prices.

**All of it is example data written by the AI and not yet checked by the team.** Every recipe has `"source": "Team-curated placeholder, not yet checked by the team"`.

## Needs a human check
- **Allergens are a safety issue.** Each ingredient's allergen list needs checking against real product labels. For example, curry powder is tagged with mustard only, but real blends vary; soy sauce is tagged with gluten and soybeans.
- **Quantities and steps** are plausible but untested.
- **`featuredRank`** (the order of "Popular recipes") is invented. It isn't based on any usage or survey data, so it shouldn't be described as popular on slides until we have real data.
- **Prices are invented.** `offers.json` has 83 example offers (Albert Heijn and Jumbo), all marked `"example": true`, with no `sourceUrl` or `collectedOn`. The team has to replace them with prices collected by hand from the stores' websites or folders (CLAUDE.md 9.5). Ginger deliberately has no Jumbo price, to exercise the "missing at one store" case.

## Coverage (bias check, CLAUDE.md 13)
- **Cuisines:** Italian 4, Mexican 3, Chinese 2, breakfast 3, and one each of Southeast Asian, North African, Indian, Turkish, West African, Spanish and Greek.
- **Diets:** vegan 8, vegetarian 16, pescatarian 17, halal 17 (conservative rule, decision D-04).
- **Gaps:** no oven, microwave or air-fryer recipes; few high-protein meat dishes; no East African, Latin American (other than Mexican), Korean or Japanese dishes. k-NN can only recommend what's in this set.

## Recipe photos (2026-12-01)

93 of the 107 recipes have a photo from Wikimedia Commons (D-35). They show the same kind of dish, not the team's cooking of this exact recipe, and the caption says so. Recipes without a photo: misir-wat, banana-mug-cake, roasted-chickpeas, moroccan-chickpea-traybake, feijao-black-beans-rice, pannenkoeken, lemon-tuna-couscous, steamed-ginger-salmon, vegetable-ciorba, mushroom-stroganoff, tuna-pasta-bake, instant-noodles-tofu-spinach, sweet-potato-black-beans, sesame-green-beans. A team photo can replace any of them: overwrite the file and change `credit`, `license` ("Own photo") and `sourceUrl` (null).

Photos are optional, one per recipe. A recipe without one keeps the text-only card (D-34), so they can be added a few at a time.

To add one:
1. Use the team's own photo of the dish, or a properly licensed one (Unsplash, Pexels, Wikimedia Commons with its licence). No AI-generated photos shown as real food (CLAUDE.md 11.7).
2. Crop it landscape, about 1200 × 800 px, under 200 KB, and save it as `public/recipes/<recipe id>.webp` (or `.jpg`), e.g. `public/recipes/shakshuka.webp`.
3. Add an entry to `data/recipe-photos.json`:
   ```json
   {
     "recipeId": "shakshuka",
     "file": "shakshuka.webp",
     "alt": "Shakshuka: eggs cooked in a red pepper and tomato sauce, in a frying pan",
     "credit": "Arin Donciu",
     "license": "Own photo",
     "sourceUrl": null
   }
   ```
   `alt` says what the photo shows (read out by screen readers on the recipe page). For a licensed photo, `credit` is the photographer, `license` its name (e.g. "Unsplash License") and `sourceUrl` the page it came from.
4. Add a row to `docs/third-party.md` (type "image").
5. Run `npm test`: it checks that every entry has its file, a real recipe id, an alt text, a credit and a licence.
