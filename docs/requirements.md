# Requirements

Format: CLAUDE.md section 14.5. Everything below is **proposed** until the team confirms it. IDs are referenced in PRs and commits.

## Functional

### FR-01 Add ingredients by searching
- **User story:** As a student on a budget, I want to type what's in my fridge and pick it from suggestions, so that I don't have to spell everything or remember exact names.
- **System requirements:**
  - The system shall suggest up to 6 matching ingredients after each typed character, including matches on Dutch and alternative names (e.g. "paprika" → Bell pepper).
  - When the field is empty and focused, the system shall show common ingredients.
  - Picking the highlighted ingredient (Enter, comma or tap) shall first ask "How much … do you have?", pre-filled with a typical pack amount, with − and + buttons and a typed amount. Enter or "Add" adds it, Escape or "Cancel" goes back to the field, and nothing is added without confirming (D-28).
  - After adding, the field shall be focused and empty for the next one. Removing an ingredient shall not move focus to the field (D-30).
- **MoSCoW:** Must
- **Acceptance:** typing "papr", pressing Enter, typing 3 and pressing Enter adds "Bell pepper ×3"; the field is then focused and empty.
- **Status:** done (on `feature/search-home`), not tested with users

### FR-02 Results grouped by readiness
- **User story:** As a student, I want to see which recipes I can cook now and which need a few things, so that I can decide quickly what to make.
- **System requirements:**
  - The system shall show three lists in a fixed order: Ready to cook (0 missing), Missing a few (1–3), Missing many (4+).
  - Each list shall show its count, and each recipe shall show "You have X of Y" and what's still needed.
  - The lists shall update within 1 s of adding or removing an ingredient.
  - A partial amount counts as missing.
- **MoSCoW:** Must
- **Acceptance:** with eggs, potatoes and onions in the fridge, "Spanish omelette" is in Ready to cook.
- **Status:** done, not tested with users

### FR-03 Diet as a hard filter
- **User story:** As a vegan (or vegetarian, halal or pescatarian) student, I want recipes that don't fit my diet to disappear, so that I don't have to check each one.
- **System requirements:** when a diet is selected, the system shall show only recipes tagged with that diet, in every list.
- **MoSCoW:** Must
- **Status:** done in the Filters sheet; onboarding step 2 not built

### FR-04 Allergies as a hard filter
- **User story:** As a student with a food allergy, I want recipes with that allergen never shown, so that I don't cook something unsafe by mistake.
- **System requirements:**
  - The system shall never show a recipe whose non-optional ingredients contain a selected EU allergen, in any list.
  - Optional ingredients with that allergen shall be hidden from the recipe.
- **MoSCoW:** Must
- **Status:** done in the Filters sheet, with unit tests (`lib/recommender/filters.test.ts`); onboarding step 1 not built

### FR-05 Undo removing ingredients
- **User story:** As a student, I want to undo removing an ingredient, so that a wrong tap doesn't cost me my list.
- **System requirements:** after removing one ingredient or clearing all, the system shall offer "Undo" for 5 s, longer while it's focused or hovered.
- **MoSCoW:** Must
- **Status:** done

### FR-06 Filters sheet
- **User story:** As a student, I want my diet, allergies and kitchen equipment in one place, so that the main screen stays simple.
- **System requirements:**
  - A "Filters" button under the search bar shall open a sheet with diet, the 14 EU allergens and equipment.
  - The apply button shall show the live result count ("Show 12 recipes").
  - The sheet shall close with Esc, Close or a tap outside, and focus shall return to the button.
- **MoSCoW:** Must
- **Status:** done

### FR-07 Sort recipes
- **User story:** As a student, I want to sort recipes by price or cooking time, so that I find a cheap or quick meal first.
- **System requirements:** a "Sort" button next to Filters shall offer Best match, Price, Cooking time, Uses most of your fridge and Fewest ingredients. The choice shall sort recipes inside each list and be remembered.
- **MoSCoW:** Must (price, time); Could (the other three)
- **Status:** done

### FR-08 Price range
- **User story:** As a student on a budget, I want to set the least and most I'll spend to finish a recipe, so that I only see recipes I can afford.
- **System requirements:**
  - A two-handle slider shall set the range in €0.10 steps, from €0 to the most expensive cost to finish (rounded up to €0.50).
  - "From" and "To" fields shall accept typed amounts like 2.50 or 2,50.
  - An invalid amount shall show "Type an amount like 2.50" and keep the typed text.
  - Recipes outside the range shall be reachable through a "Show N recipes outside …" button.
- **MoSCoW:** Must
- **Acceptance:** typing 3,50 in "To" shows only recipes that cost ≤ €3.50 to finish, and the button lists the rest.
- **Status:** done, with example prices (decision D-15)

### FR-09 Start page
- **User story:** As a student opening the app, I want to see only what I need to start a search, so that I'm not overwhelmed.
- **System requirements:** `/recipes` shall first show only the brand, "What are we cooking?", the price range, the ingredient search, Filters and Sort. Results shall appear below after the first committed search. When ingredients, a price range, filters or a sort are already saved, the tab shall open directly on the results, never showing the start screen first (D-31).
- **MoSCoW:** Must
- **Status:** done

### FR-10 Committed searches
- **User story:** As a student, I want the results to stay still while I'm still typing or dragging, so that the page doesn't jump around.
- **System requirements:**
  - Results shall update only when a search is committed: Enter or leaving the ingredient field, confirming an ingredient's amount, releasing a price handle, entering a typed price, applying filters or choosing a sort.
  - Applying a price range, filters or a sort shall search even with an empty fridge (D-29).
  - Enter in the ingredient field or the arrow button shall search even with an empty fridge; only leaving the field does not (D-32).
  - A "Find recipes" button shall also commit the search.
  - While the answer is on its way (simulated 500 ms), the search controls shall be inactive and keep keyboard focus. "Finding recipes…" shall be shown, plus skeleton cards when there are no results yet.
- **MoSCoW:** Must
- **Status:** done

### FR-14 Results in pages of five
- **User story:** As a student, I want a few good recipes first, so that I'm not overwhelmed by a long list.
- **System requirements:**
  - The system shall show the first 5 recipes of a search, in list order.
  - "Show 5 more" shall load the next 5 from the server.
  - The page shall show "Showing N of M recipes", and each list heading shall show its total count.
- **MoSCoW:** Must
- **Status:** done

### FR-11 My fridge
- **User story:** As a student, I want to see and correct what Cooly thinks is in my fridge, so that the matches are right.
- **System requirements:**
  - The Fridge tab shall list the ingredients grouped by category, each with − and + buttons (50 g, 100 ml or 1 piece per tap), a field to type the amount, and remove with undo.
  - "Add ingredients" shall open the recipes search with the field focused.
  - The empty state shall say "Your fridge is empty. Add a few things you have, like pasta or eggs."
- **MoSCoW:** Must
- **Status:** done

### FR-12 Shopping list
- **User story:** As a student, I want one list of what to buy, per supermarket, so that I can shop quickly and know the total.
- **System requirements:**
  - "Add missing to shopping list" on a recipe shall add the missing items with the cheapest store, packs and price.
  - The Shopping list tab shall group items by store, show a total per store and overall, let you tick items, and clear ticked items with undo.
- **MoSCoW:** Must
- **Status:** done, with example prices

### FR-13 Settings
- **User story:** As a student with low vision, motion sensitivity or tired eyes, I want to adjust how Cooly looks, so that I can use it comfortably.
- **System requirements:**
  - Settings shall offer: theme (light, dark, same as my phone); text size (17, 20, 24 or 28 px, applied everywhere); motion (follow phone, reduce, allow); high contrast; always underline links.
  - It shall also offer food preferences (diet, allergies, equipment), basics I always have, a note on what's stored, and "Reset my data" with confirmation.
  - Every change shall save immediately.
- **MoSCoW:** Must (theme, text size, motion, reset); Should (high contrast, underline links)
- **Status:** done

### FR-15 Recipe as PDF
- **User story:** As a student, I want to save a recipe as a PDF, so that I can cook from it offline or send it to a flatmate.
- **System requirements:**
  - Each recipe page shall have a "Download as PDF" button that opens the browser's print window, with a hint to choose "Save as PDF" (D-33).
  - The printed page shall show the Cooly wordmark, title, time, servings, summary, every ingredient with its amount (optional ones hidden for the user's allergies stay hidden), the steps, the allergy disclaimer and the recipe's URL; no navigation, buttons, prices or fridge status; black on white in both themes.
  - The suggested file name shall be "<recipe title> - Cooly recipe".
- **MoSCoW:** Should
- **Status:** done, not tested with users; nutrition is not printed yet because the recipes have no nutrition data

### FR-16 Recipe photos
- **User story:** As a student, I want to see what a dish looks like, so that I can pick something I feel like eating.
- **System requirements:**
  - A recipe with a photo shall show it across the top of its card (with everything the card showed before still below it) and large on the recipe page, with the photo's credit and licence (D-34).
  - A recipe without a photo shall keep the text-only card.
  - Every photo shall have an alt text, a credit and a licence; tests shall fail otherwise.
- **MoSCoW:** Could
- **Status:** done: 93 of 107 recipes have a Wikimedia Commons photo (D-35); not tested with users

## Non-functional

| ID | Requirement | MoSCoW | Status |
|---|---|---|---|
| NFR-01 | All text has ≥ 4.5:1 contrast; control borders, icons and the focus ring ≥ 3:1; in light and dark | Must | Tokens from CLAUDE.md 11.3; no Lighthouse/axe run yet |
| NFR-02 | All touch targets are ≥ 44 × 44 px | Must | Checked on the Recipes screen at 390 px |
| NFR-03 | Works without an account | Must | Done (data stays in the browser) |
| NFR-04 | No horizontal scrolling at 320 px wide with text at 200% | Must | Checked on the Recipes screen |
| NFR-05 | Status is never shown by colour alone (shape + word + count) | Must | Done |
| NFR-06 | Layout has no horizontal scrolling at 390 px with the largest text size (28 px body) | Must | Checked on Recipes and Settings |
| NFR-07 | Results appear ≤ 1 s after a committed search, with a visible loading state from the first frame (simulated server: 500 ms) | Must | Done locally; to re-check once a real server exists |
| NFR-08 | All scroll motion stops when the phone's reduce-motion setting or Settings → Reduce motion is on | Must | Checked |
