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

### 2026-12-01 18:45 · feature/open-on-results
- **Tool:** Claude (Claude Opus 5.5)
- **Type:** logic
- **Core prompt for slides:** no
- **Prompt (verbatim):**
  > Well, so when moving to the recipe tab, the first time the first screen loads, and after that the recipes are loaded, even though some filters are selected. Make it so the website first checks if there are selected filters, and if so, loads the page with the recipes, not the first page. Thank you very much.
- **AI output:** `components/recipes/RecipesScreen.tsx`: a layout effect checks the saved fridge, price range, filters and sort before the first paint and, if any is set, starts the search at once (skeleton cards while loading). The screen is invisible until the saved state is read, and layout transitions are switched on only from the next frame, so nothing glides into place on open. Decision D-31, FR-09 updated.
- **Human in the loop:** the teammate reported the behaviour and set the rule. The AI widened "filters" to everything that can start a search since D-29 (price range, filters, sort, ingredients), to keep one rule. Pending PR review.
- **AI issues found:**
  - The old code only auto-searched with ingredients in the fridge, and even then showed the start screen for the 500 ms simulated wait, because results only counted as "shown" once the answer arrived.
  - React's lint rule against setState in an effect fired; here the extra render before paint is the point (the saved state lives in localStorage), so it is disabled for that one line with a comment.
  - Checked frame by frame in the static Pages build, on a direct open and on a tab switch from Fridge: with something saved, the first visible frame is the results; with nothing saved, the start screen.
- **Requirements:** FR-09, FR-10
- **Commit / PR:** see `git log` on feature/open-on-results

### 2026-12-01 18:54 · feature/enter-and-pdf
- **Tool:** Claude (Claude Opus 5.5)
- **Type:** UI scaffolding, logic
- **Core prompt for slides:** no
- **Prompt (verbatim):**
  > Make it so on the first page, when you just press the enter key on the search tab for the ingredients, the recipes show up. And also add a tab when you select a recipe where you can download the recipe as a PDF file. Thank you very much.
- **AI output:**
  - `IngredientSearch` now tells the screen whether a commit was explicit (Enter, arrow button) or just focus leaving; on Recipes, explicit commits search with an empty fridge.
  - `components/recipes/DownloadPdfButton.tsx` on the recipe page; a print-only ingredient list in `RecipeIngredients`; print-only wordmark and URL footer; `@media print` tokens in `app/globals.css`; tab bar, back link and buttons hidden in print.
  - Decisions D-32, D-33; FR-10 updated, FR-15 added.
- **Human in the loop:** the teammate asked for both features. The AI read "a tab" as a button on the recipe page, and followed CLAUDE.md's rule of print + "Save as PDF" instead of adding a PDF library; a one-tap download is listed in D-33 as an option for the team. Pending PR review.
- **AI issues found:**
  - Making Enter search on the start page must not make blur search too, or tapping anywhere would start one; commits now carry an `explicit` flag.
  - A fixed 11 pt print size was overridden by the Large text setting (a more specific selector); the override was dropped so the PDF follows the text-size setting instead.
  - "1 × onions" read badly with the plural ingredient names; the print list uses the app's "Onions ×1" format.
  - Checked by rendering the static build to PDF in light and dark theme (both black on white, one A4 page for Shakshuka) and by checking that Enter and the arrow button search while tapping away doesn't.
- **Requirements:** FR-10, FR-15
- **Commit / PR:** see `git log` on feature/enter-and-pdf

### 2026-12-01 19:10 · fix/blur-keeps-results
- **Tool:** Claude (Claude Opus 5.5)
- **Type:** debugging
- **Core prompt for slides:** no
- **Prompt (verbatim):**
  > ownerul a inchis site ul, de acum voi lucra doar local. deschide o versiune a siteului local
  >
  > (English: the owner closed the site, from now on I'll only work locally. Open a local version of the site.)
- **AI output:** opened the teammate's local dev server in the desktop app's browser and walked through the main flow. Found and fixed a bug in `components/recipes/RecipesScreen.tsx`: after Enter on an empty fridge (D-32), tapping "Start prepping" sent the screen back to the start page instead of opening the recipe. "Reset filters" now always searches.
- **Human in the loop:** the teammate started the dev server; the AI tested in the browser and found the bug itself. Pending review.
- **AI issues found:** the bug came from the AI's own D-32 change. Tapping a link moves focus out of the search field; that commit ran a search with an empty fridge, which reset to the start screen and removed the link mid-click. Leaving the field now never resets the screen; removing the last ingredient and Clear all still do. The earlier automated check had tested Enter and tapping away, but not tapping a recipe afterwards.
- **Requirements:** FR-09, FR-10
- **Commit / PR:** see `git log` on fix/blur-keeps-results

### 2026-12-01 19:15 · feature/recipe-photos
- **Tool:** Claude (Claude Opus 5.5)
- **Type:** UI scaffolding
- **Core prompt for slides:** yes (the AI proposed a thumbnail, the team chose the large photo)
- **Prompt (verbatim):**
  > vreau sa adaug si niste imagini pentru preparate, cum ai propune sa le afisez?
  >
  > B dar vrem si informatiile de need
  >
  > (English: I also want to add some photos of the dishes, how would you suggest showing them? / B, but we also want the "need" information.)
- **AI output:**
  - A mock-up of two card layouts (A: thumbnail beside the title, recommended; B: large photo across the top) and the recipe page.
  - Option B built: `components/recipes/RecipeCard.tsx` (photo on top, the full card below), `app/recipes/[id]/page.tsx` (large photo with credit, smaller in print, tighter printed steps).
  - `data/recipe-photos.json` (empty) and `lib/photos.ts`; `lib/photos.test.ts` checks every entry has its file, a real recipe, alt text, credit and licence; `public/recipes/README.md`; `NEXT_PUBLIC_BASE_PATH` in `next.config.ts` so photo paths work on GitHub Pages too.
  - Decision D-34 (replaces D-08), FR-16, "Recipe photos" in `docs/data-notes.md`.
- **Human in the loop:** the AI recommended the thumbnail (more recipes per screen); the teammate chose the large photo and asked to keep the "Need" line. No photos were added: CLAUDE.md 11.7 allows only the team's own or properly licensed photos, so the team supplies them.
- **AI issues found:**
  - Plain `<img>` tags don't get the `/Cooly` prefix on GitHub Pages, so photo paths would have broken there; the prefix is now passed in by `next.config.ts`.
  - With a photo, the Shakshuka PDF went to two pages; the printed photo and the step spacing were reduced, and it fits on one page again.
  - Checked with temporary grey "TEST PHOTO" images (removed before committing), at 390 × 844 in light and dark, in the static build.
- **Requirements:** FR-16, FR-15
- **Commit / PR:** see `git log` on feature/recipe-photos

### 2026-12-01 19:58 · feature/recipe-photos
- **Tool:** Claude (Claude Opus 5.5)
- **Type:** data, UI scaffolding
- **Core prompt for slides:** yes (AI-sourced photos with licence checks, and what the AI rejected)
- **Prompt (verbatim):**
  > astea sunt retetele, vreau sa adaugi pozele, ai grija sa aiba sizeul bun pentru aplicatie, asigura te ca arata bine cu pozele adaugate si ca totul e functional, verifica aspectul dupa
  >
  > (English: these are the recipes, I want you to add the photos, make sure they're the right size for the app, make sure it looks good with the photos and that everything works, check the look afterwards.) The teammate attached the list of 107 recipes from `feature/backend`.
- **AI output:**
  - Merged `feature/backend` (107 recipes, 150 ingredients, Jumbo and Dirk prices) into the app; no conflicts, all tests pass.
  - Searched Wikimedia Commons for every recipe (free licences, at least 1000 px wide, landscape), reviewed the candidates on contact sheets and picked one per recipe.
  - Cropped and saved 93 photos as 1200 × 800 WebP (38–187 KB, 9.4 MB in total) in `public/recipes/`, with author, licence and source in `data/recipe-photos.json`; the photo caption links to the source.
  - Decision D-35; `docs/third-party.md` and `docs/data-notes.md` updated.
- **Human in the loop:** the teammate supplied the recipe list and asked for the photos. The AI chose Commons over AI-generated images because CLAUDE.md 11.7 allows only own or licensed photos. The team should look through the photos and replace any with their own.
- **AI issues found:**
  - Search results were often wrong (a hot-air balloon for misir wat, a town square for menemen, packaging for roti); every pick was checked by eye.
  - After picking, the Commons file titles showed 8 photos that misrepresent the recipe, 5 of them meat on vegan or vegetarian recipes (lamb noodle soup, lamb ciorbă, beef stroganoff, Sichuan beans). They were removed; those recipes keep the text-only card.
  - Two picks were left out of the first save by mistake (minestrone, sesame green beans) and caught by a count check.
  - CC BY and BY-SA require naming the change; the caption says "cropped" and links to the source.
  - Checked in the static build at 390 × 844 in light and dark: 0 failed requests, photos lazy-load, "Show 5 more" works, recipe pages without a photo keep the text layout, the PDF prints the photo small.
- **Requirements:** FR-16, FR-15
- **Commit / PR:** see `git log` on feature/recipe-photos
