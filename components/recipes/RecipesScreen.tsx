"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowsDownUp, CaretDown, SlidersHorizontal, Wallet } from "@phosphor-icons/react";
import { BudgetSheet } from "@/components/recipes/BudgetSheet";
import { FilterSheet } from "@/components/recipes/FilterSheet";
import { IngredientSearch } from "@/components/recipes/IngredientSearch";
import { RecipeCard } from "@/components/recipes/RecipeCard";
import { SortSheet } from "@/components/recipes/SortSheet";
import { useFlip } from "@/components/recipes/useFlip";
import { useReveal } from "@/components/recipes/useReveal";
import { STATUS_LABEL } from "@/components/ui/StatusPill";
import { card as cardStyle, chip, chipActive, secondaryButton } from "@/components/ui/styles";
import { nextUndoId, type UndoOffer, UndoToast } from "@/components/ui/UndoToast";
import { fetchRecipes, PAGE_SIZE, type RecommendPage, type RecommendQuery } from "@/lib/api";
import { INGREDIENTS_BY_ID, OFFERS, PRICES_ARE_EXAMPLES, PRICES_CHECKED_ON, RECIPES, STORES } from "@/lib/data";
import { formatEUR, plural, spokenAmount } from "@/lib/format";
import { STATUS_ORDER } from "@/lib/recommender/matching";
import { ANY_PRICE, type PriceRange as Range, rank, type Ranked, SORT_OPTIONS } from "@/lib/recommender/ranking";
import type { Constraints, Fridge, Ingredient, Status } from "@/lib/types";
import { useToday } from "@/lib/use-today";
import {
  activeFilterCount,
  addToFridge,
  constraintsStore,
  fridgeStore,
  NO_CONSTRAINTS,
  priceRangeStore,
  removeFromFridge,
  sortStore,
  staplesStore,
} from "@/lib/user-state";

/**
 * "You can cook 3 recipes right now." Numbers over adjectives.
 * With a price range set, it says so, because a free-to-cook recipe can sit below a "From" price.
 */
function summary(counts: Record<Status, number>, range: Range, hasItems: boolean): string {
  const { ready, few, many } = counts;
  const limited = range.minCents > 0 || range.maxCents !== null;
  const scope = limited ? " in this price range" : "";
  // Searched with only a price, filters or a sort (D-29): say what's there and what would help.
  if (!hasItems) return `${plural(ready + few + many, "recipe", "recipes")}${scope}. Add what you have to see what you can cook.`;
  if (ready > 0) return `You can cook ${plural(ready, "recipe", "recipes")} right now${scope}.`;
  if (few > 0)
    return `Nothing${scope} is ready yet, but ${plural(few, "recipe is", "recipes are")} missing only a few things.`;
  return limited
    ? "Nothing in this price range is close yet."
    : "Nothing is close yet. Add a few more things you have.";
}

/** Rounds the slider's top end up to the next 50 cents, so it reads as a round number. */
const sliderLimit = (maxCents: number) => Math.max(50, Math.ceil(maxCents / 50) * 50);

/** Short label for the budget chip: "Any price", "Up to €4.50", "From €1.00" or "€1.00 – €4.50". */
function budgetLabel(range: Range): string {
  if (range.minCents === 0 && range.maxCents === null) return "Any price";
  if (range.minCents === 0) return `Up to ${formatEUR(range.maxCents!)}`;
  if (range.maxCents === null) return `From ${formatEUR(range.minCents)}`;
  return `${formatEUR(range.minCents)} – ${formatEUR(range.maxCents)}`;
}

/** True when a price range, a filter or a sort other than Best match is set: enough to search with. */
function hasCriteria(): boolean {
  const range = priceRangeStore.get();
  return (
    range.minCents > 0 || range.maxCents !== null || activeFilterCount(constraintsStore.get()) > 0 || sortStore.get() !== "recommended"
  );
}

/**
 * The start page and the results in one screen. At first it shows the question and the search
 * controls. Results appear below once a search is committed: leaving the ingredient field with at least
 * one ingredient added, or Enter, the arrow button, a budget, filters or a sort, which search even with
 * an empty fridge (D-29, D-32). Emptying the fridge goes back to the start screen unless a
 * price, a filter or a sort is still set.
 * Each search goes through fetchRecipes(), which simulates the server round trip.
 */
export function RecipesScreen() {
  const storedFridge = fridgeStore.useValue();
  const constraints = constraintsStore.useValue() ?? NO_CONSTRAINTS;
  const sort = sortStore.useValue() ?? "recommended";
  const range = priceRangeStore.useValue() ?? ANY_PRICE;
  const staples = staplesStore.useValue();
  const today = useToday();

  const [result, setResult] = useState<RecommendPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [committedByUser, setCommitted] = useState(false);
  const [undo, setUndo] = useState<UndoOffer | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [showOutside, setShowOutside] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  /** The query behind the results on screen, so "Show more" asks for the next page of the same search. */
  const applied = useRef<RecommendQuery | null>(null);

  const hydrated = storedFridge !== null && today !== null && staples !== null;
  const fridge = useMemo(() => storedFridge ?? {}, [storedFridge]);
  const hasItems = Object.keys(fridge).length > 0;
  const committed = committedByUser || result !== null;

  /** Sends the current search (read fresh from the stores) and shows the answer when it arrives. */
  const send = useCallback(
    (announce?: (r: RecommendPage) => string) => {
      if (!today) return;
      const id = ++request.current;
      const query: RecommendQuery = {
        fridge: fridgeStore.get(),
        staples: staplesStore.get(),
        constraints: constraintsStore.get(),
        sort: sortStore.get(),
        range: priceRangeStore.get(),
        today,
      };
      applied.current = query;
      fetchRecipes(query).then((page) => {
        if (id !== request.current) return; // a newer search was sent meanwhile
        setResult(page);
        setLoading(false);
        setAnnouncement(
          announce ? announce(page) : summary(page.counts, query.range, Object.keys(query.fridge).length > 0),
        );
      });
    },
    [today],
  );

  /** Next page of the same search (decision D-25). */
  function showMore() {
    if (!result || !applied.current || loadingMore) return;
    const id = request.current;
    setLoadingMore(true);
    fetchRecipes(applied.current, result.items.length).then((page) => {
      if (id !== request.current) return; // a new search replaced these results
      const shown = result.items.length + page.items.length;
      setResult({ ...page, items: [...result.items, ...page.items], offset: 0 });
      setLoadingMore(false);
      setAnnouncement(`Showing ${shown} of ${plural(page.total, "recipe", "recipes")}.`);
    });
  }

  /** Back to the start screen, dropping any answer still on its way. */
  const reset = useCallback(() => {
    request.current++;
    setLoading(false);
    setCommitted(false);
    setResult(null);
  }, []);

  /**
   * A committed search from the user: controls go inactive until the answer arrives.
   * `force` (applying a budget, filters or a sort) searches even with nothing in the fridge (D-29).
   */
  const search = useCallback(
    (announce?: (r: RecommendPage) => string, force = false) => {
      if (Object.keys(fridgeStore.get()).length === 0 && !force && !hasCriteria()) {
        // Nothing to search with, e.g. focus just left the empty field: leave the screen as it is.
        // Not a reset: after Enter on an empty fridge (D-32), tapping a recipe link moves focus out of the
        // field, and going back to the start screen here would pull the link away mid-click. Removing the
        // last ingredient or Clear all go back to the start screen themselves (remove, clear).
        return;
      }
      setCommitted(true);
      setLoading(true);
      setLoadingMore(false);
      setShowOutside(false);
      send(announce);
    },
    [send],
  );

  /*
    Opening the tab with ingredients, a price, filters or a sort already saved goes straight to the
    results, with skeleton cards while they load, instead of showing the start screen first (D-31).
    A layout effect, so the choice is made before the first paint and the start screen never flashes.
  */
  const started = useRef(false);
  const [settled, setSettled] = useState(false);
  useLayoutEffect(() => {
    if (!hydrated || started.current) return;
    started.current = true;
    // The saved state lives in localStorage (an external store) and is only readable after hydration; switching
    // to the results here, before paint, is the point, so the extra render is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Object.keys(fridgeStore.get()).length > 0 || hasCriteria()) search();
    // Layout transitions only from the next frame on, so the screen doesn't glide into place on open.
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, [hydrated, search]);

  // "Add ingredients" on the Fridge screen links here with #add.
  useEffect(() => {
    if (hydrated && window.location.hash === "#add") document.getElementById("ingredient-search")?.focus();
  }, [hydrated]);

  // Live preview for the slider's top end and the Filters sheet count; the list itself waits for a commit.
  const preview = useCallback(
    (c: Constraints, r: Range = ANY_PRICE) =>
      rank({
        recipes: RECIPES,
        fridge,
        staples: new Set(staples ?? []),
        byId: INGREDIENTS_BY_ID,
        constraints: c,
        offers: OFFERS,
        stores: STORES,
        today: today ?? "",
        sort,
        range: r,
      }),
    [fridge, staples, today, sort],
  );
  const maxCents = result?.maxCents ?? (hydrated ? preview(constraints).maxCents : 0);
  const limitCents = sliderLimit(maxCents);
  const sortOption = SORT_OPTIONS.find((o) => o.id === sort)!;
  const filterCount = activeFilterCount(constraints);

  const order = result ? [hasItems, ...result.items.map((r) => r.match.recipe.id)].join(",") : "";
  useFlip(listRef, order);
  useReveal(listRef, `${order}|${showOutside}`);

  const offerUndo = useCallback(
    (message: string, previous: Fridge) => {
      setUndo({
        id: nextUndoId(),
        message,
        undo: () => {
          fridgeStore.set(previous);
          search();
        },
      });
    },
    [search],
  );
  const clearUndo = useCallback(() => setUndo(null), []);

  function add(ingredient: Ingredient, quantity: number) {
    addToFridge(ingredient.id, quantity);
    setAnnouncement(`Added ${spokenAmount(quantity, ingredient)}.`);
  }

  function remove(ingredient: Ingredient) {
    const previous = fridgeStore.get();
    removeFromFridge(ingredient.id);
    if (Object.keys(fridgeStore.get()).length === 0 && !hasCriteria()) reset();
    setAnnouncement(`Removed ${ingredient.name.toLowerCase()}.`);
    offerUndo(`Removed ${ingredient.name.toLowerCase()}.`, previous);
  }

  function clear() {
    const previous = fridgeStore.get();
    const count = Object.keys(previous).length;
    fridgeStore.set({});
    if (!hasCriteria()) reset();
    setAnnouncement(`Removed all ${plural(count, "ingredient", "ingredients")}.`);
    offerUndo(`Removed ${plural(count, "ingredient", "ingredients")}.`, previous);
  }

  const card = (r: Ranked, withMatch: boolean) => (
    <li key={r.match.recipe.id} data-flip={r.match.recipe.id} className="reveal scroll-fx">
      <RecipeCard recipe={r.match.recipe} match={withMatch ? r.match : null} completion={r.completion} />
    </li>
  );

  const remaining = result ? result.total - result.items.length : 0;
  const budgetSet = range.minCents > 0 || range.maxCents !== null;

  return (
    <>
      {/*
        Start screen: just the question and the search bar, centred in the space above the tab bar.
        After the first search this block shrinks to its content, so everything glides up to the top.
      */}
      <div
        className={`flex flex-col justify-center ${settled ? "transition-[min-height] duration-300 ease-out" : ""} ${
          // Hidden until the saved state is read, so a returning user never sees the wrong screen.
          hydrated ? "" : "invisible"
        } ${
          committed ? "min-h-0" : "mx-auto min-h-[calc(100dvh-8rem-env(safe-area-inset-bottom))] w-full max-w-[20.5rem]"
        }`}
      >
        {/* Scrolls away with a fade and slight shrink as you scroll down (hero-fx in globals.css). */}
        <header className={`hero-fx ${settled ? "transition-[padding] duration-200 ease-out" : ""} ${committed ? "pt-8" : "text-center"}`}>
          <h1 className={`font-display font-extrabold ${committed ? "text-2xl" : "text-[1.875rem] leading-tight"}`}>
            What are we cooking?
          </h1>
        </header>

        {/*
        While a search is on its way the controls are inactive, so the busy state is visible.
        Not `disabled`: that would throw keyboard focus out of the field the user is in.
      */}
        <div
          aria-disabled={loading}
          onKeyDownCapture={(e) => {
            if (loading && e.key !== "Tab") {
              e.preventDefault(); // no typing
              e.stopPropagation(); // and no Enter or arrow handling further down
            }
          }}
          className={`scroll-fx transition-opacity duration-150 ${committed ? "mt-5" : "mt-7"} ${loading ? "pointer-events-none opacity-60" : ""}`}
        >
          <IngredientSearch
            fridge={fridge}
            onAdd={add}
            onRemove={remove}
            onClear={clear}
            onCommit={(explicit) => search(undefined, explicit)}
          />

          {/*
            Budget, filters and sort. On the start screen they sit in a centred grid under the search bar:
            the budget as wide as the bar, Filters and Sort half each. With results showing they shrink to
            one row of small chips (it scrolls sideways if the text is large), so recipes stay in view.
          */}
          <div
            className={
              committed ? "no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1" : "mt-3 grid grid-cols-2 gap-2"
            }
          >
            {hydrated && (
              <BudgetSheet
                trigger={
                  <button
                    type="button"
                    className={`${chip} ${budgetSet ? chipActive : ""} ${committed ? "" : "col-span-2 justify-center"}`}
                  >
                    <Wallet size={18} aria-hidden="true" />
                    <span className="sr-only">Budget: </span>
                    <span className="tabular-nums">{budgetLabel(range)}</span>
                    <CaretDown size={14} aria-hidden="true" className="text-ink-muted" />
                  </button>
                }
                open={budgetOpen}
                onOpenChange={setBudgetOpen}
                value={range}
                onApply={(next) => {
                  priceRangeStore.set(next);
                  search(undefined, true);
                }}
                limitCents={limitCents}
                mostExpensiveCents={maxCents}
                examplePrices={PRICES_ARE_EXAMPLES}
                countFor={(draft) => preview(constraints, draft).ranked.length}
              />
            )}
            <FilterSheet
              trigger={
                <button
                  type="button"
                  className={`${chip} ${filterCount > 0 ? chipActive : ""} ${committed ? "" : "justify-center"}`}
                >
                  <SlidersHorizontal size={18} aria-hidden="true" />
                  Filters
                  {filterCount > 0 && <span className="tabular-nums">· {filterCount}</span>}
                </button>
              }
              open={filtersOpen}
              onOpenChange={setFiltersOpen}
              value={constraints}
              onApply={(next) => {
                constraintsStore.set(next);
                search((r) => `Filters applied. ${plural(r.total, "recipe matches", "recipes match")}.`, true);
              }}
              countFor={(draft) => preview(draft, range).ranked.length}
            />
            <SortSheet
              trigger={
                <button type="button" className={`${chip} ${committed ? "" : "min-w-0 justify-center"}`}>
                  <ArrowsDownUp size={18} aria-hidden="true" />
                  <span className="sr-only">Sort: </span>
                  {sortOption.short}
                  <CaretDown size={14} aria-hidden="true" className="text-ink-muted" />
                </button>
              }
              open={sortOpen}
              onOpenChange={setSortOpen}
              value={sort}
              onChange={(next) => {
                sortStore.set(next);
                search(() => `Sorted by ${SORT_OPTIONS.find((o) => o.id === next)!.label.toLowerCase()}.`, true);
              }}
            />
          </div>
        </div>
      </div>

      {committed && (
        <div ref={listRef} aria-busy={loading || !result} className="mt-8">
          {loading && (
            <p role="status" className="mb-4 text-secondary text-ink-muted">
              Finding recipes…
            </p>
          )}
          {!result ? (
            loading && <Skeleton />
          ) : (
            <div className={`transition-opacity duration-150 ${loading ? "opacity-50" : ""}`}>
              {result.total === 0 && result.outside.length === 0 ? (
                <NoResults
                  text="No recipe fits these filters."
                  action="Reset filters"
                  onAction={() => {
                    constraintsStore.set(NO_CONSTRAINTS);
                    search(undefined, true); // an explicit action: show everything again, even with an empty fridge
                  }}
                />
              ) : (
                <>
                  <p className="scroll-fx font-display text-title-2 font-semibold">{summary(result.counts, range, hasItems)}</p>
                  {STATUS_ORDER.map((status) => {
                    const list = result.items.filter((r) => r.match.status === status);
                    // Empty lists are never shown, and a list whose recipes are all on later pages
                    // appears once "Show more" reaches it.
                    if (list.length === 0) return null;
                    return (
                      <section key={status} aria-labelledby={`list-${status}`} className="mt-8">
                        <h2
                          id={`list-${status}`}
                          className="scroll-fx flex items-baseline gap-2 text-body font-semibold"
                        >
                          {STATUS_LABEL[status]}{" "}
                          <span className="text-secondary font-medium text-ink-muted tabular-nums">
                            {result.counts[status]}
                          </span>
                        </h2>
                        <ul className="mt-3 flex flex-col gap-3">{list.map((r) => card(r, true))}</ul>
                      </section>
                    );
                  })}
                </>
              )}

              {result.total > 0 && (
                <div className="mt-6 text-center">
                  <p className="text-secondary text-ink-muted tabular-nums">
                    Showing {result.items.length} of {plural(result.total, "recipe", "recipes")}
                  </p>
                  {remaining > 0 && (
                    <button
                      type="button"
                      onClick={showMore}
                      aria-disabled={loadingMore}
                      className={`mt-3 w-full ${secondaryButton} ${loadingMore ? "opacity-60" : ""}`}
                    >
                      {loadingMore ? "Loading more recipes…" : `Show ${Math.min(PAGE_SIZE, remaining)} more`}
                    </button>
                  )}
                </div>
              )}

              {result.outside.length > 0 && (
                // Nothing is hidden silently.
                <section aria-label="Outside your budget" className="mt-8">
                  <button
                    type="button"
                    aria-expanded={showOutside}
                    onClick={() => setShowOutside(!showOutside)}
                    className="min-h-11 text-left text-secondary font-semibold text-accent"
                  >
                    {showOutside ? "Hide" : "Show"} {plural(result.outside.length, "recipe", "recipes")} outside your
                    budget
                  </button>
                  {showOutside && (
                    <ul className="mt-3 flex flex-col gap-3">{result.outside.map((r) => card(r, true))}</ul>
                  )}
                </section>
              )}

              <p className="mt-10 text-label text-ink-muted">
                Basics you always have (set in Settings) aren&apos;t counted.{" "}
                {PRICES_ARE_EXAMPLES || !PRICES_CHECKED_ON
                  ? "Prices are example data for now."
                  : `Prices from ${STORES.map((st) => st.name).join(" and ")}, checked on ${PRICES_CHECKED_ON}.`}
              </p>
            </div>
          )}
        </div>
      )}

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <UndoToast key={undo?.id} offer={undo} onDone={clearUndo} />
    </>
  );
}

/** Placeholder cards while the first page loads. */
function Skeleton() {
  return (
    <ul aria-hidden="true" className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <li key={i} className={`${cardStyle} p-4`}>
          <div className="h-6 w-3/4 rounded-full bg-line" />
          <div className="mt-3 h-4 w-1/2 rounded-full bg-line" />
          <div className="mt-5 h-12 rounded-control bg-line" />
        </li>
      ))}
    </ul>
  );
}

function NoResults({ text, action, onAction }: { text: string; action: string; onAction: () => void }) {
  return (
    <div className={`${cardStyle} p-5`}>
      <p className="font-medium">{text}</p>
      <button type="button" onClick={onAction} className={`mt-4 w-full ${secondaryButton} bg-raised`}>
        {action}
      </button>
    </div>
  );
}
