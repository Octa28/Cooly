# AI log: Moldovan Mihai

Append-only. Format: CLAUDE.md section 14.1.

### 2026-12-01 18:28 · feature/search-tweaks
- **Tool:** Claude (Claude Opus 5.5)
- **Type:** UI scaffolding, logic
- **Core prompt for slides:** no
- **Prompt (verbatim):**
  > 1. when adding ingredients, ask the quantity before adding to the fridge
  > 2. stop focusing on ingredient search each time we remove an ingredient
  > 3. in the first page, make so the search starts even if the  user only enters a price, a filter or a sorting order
- **AI output:**
  - `components/recipes/IngredientSearch.tsx`: a "How much … do you have?" step after picking a suggestion (stepper, typed amount, Add, Cancel, Escape), on Recipes and on Fridge. `onAdd` now receives the amount.
  - Removing a chip or pressing Clear all moves focus to the neighbouring chip or the search area, not the field.
  - `components/recipes/RecipesScreen.tsx`: budget, filters and sort commit a search with an empty fridge; a summary for searches without ingredients.
  - `lib/format.ts`: shared `QUANTITY_STEP`, `UNIT_WORD`, `parseAmount` (also used by the Fridge rows).
  - Decisions D-28 to D-30; FR-01 and FR-10 updated.
- **Human in the loop:** the teammate set all three changes. D-28 replaces D-05 and D-29 undoes commit a39f255, both earlier choices of Octavian, so they are logged as proposed for the team to confirm. Pending PR review.
- **AI issues found:**
  - Enter used to add and search in one go; with the amount step it would have searched before anything was added. Enter on a suggestion now only opens the amount step.
  - "How much onions" read wrong for things you count; it now says "How many" for pieces.
  - An amount left unconfirmed when focus leaves the search is dropped rather than added, so nothing goes in the fridge silently.
- **Requirements:** FR-01, FR-10, FR-11, NFR-02
- **Commit / PR:** see `git log` on feature/search-tweaks
