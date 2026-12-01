"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowsDownUp, List } from "@phosphor-icons/react";
import { FilterSheet } from "@/components/recipes/FilterSheet";
import { IngredientSearch } from "@/components/recipes/IngredientSearch";
import { PriceRange } from "@/components/recipes/PriceRange";
import { RecipeCard } from "@/components/recipes/RecipeCard";
import { SortSheet } from "@/components/recipes/SortSheet";
import { useFlip } from "@/components/recipes/useFlip";
import { useReveal } from "@/components/recipes/useReveal";
import { StatusMark, STATUS_LABEL } from "@/components/ui/StatusMark";
import { nextUndoId, type UndoOffer, UndoToast } from "@/components/ui/UndoToast";
import { fetchRecipes, PAGE_SIZE, type RecommendPage, type RecommendQuery } from "@/lib/api";
import { INGREDIENTS_BY_ID, OFFERS, PRICES_ARE_EXAMPLES, RECIPES, STORES } from "@/lib/data";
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
 * "You can cook 3 recipes right now." (section 11.9: numbers over adjectives).
 * With a price range set, it says so, because a free-to-cook recipe can sit below a "From" price.
 */
function summary(counts: Record<Status, number>, range: Range): string {
  const { ready, few } = counts;
  const limited = range.minCents > 0 || range.maxCents !== null;
  const scope = limited ? " in this price range" : "";
  if (ready > 0) return `You can cook ${plural(ready, "recipe", "recipes")} right now${scope}.`;
  if (few > 0) return `Nothing${scope} is ready yet, but ${plural(few, "recipe is", "recipes are")} missing only a few things.`;
  return limited ? "Nothing in this price range is close yet." : "Nothing is close yet. Add a few more things you have.";
}

/** Rounds the slider's top end up to the next 50 cents, so it reads as a round number. */
const sliderLimit = (maxCents: number) => Math.max(50, Math.ceil(maxCents / 50) * 50);

/**
 * The start page and the results in one screen (decision D-17). At first it shows only the brand,
 * the question and the search controls. Results appear below once a search is committed: Enter or
 * leaving the ingredient field, releasing the price slider, typing a price, applying filters or a sort.
 * Each commit goes through fetchRecipes(), which simulates the server round trip.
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
        setAnnouncement(announce ? announce(page) : summary(page.counts, query.range));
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

  /** A committed search from the user: controls go inactive until the answer arrives. */
  const search = useCallback(
    (announce?: (r: RecommendPage) => string) => {
      setCommitted(true);
      setLoading(true);
      setLoadingMore(false);
      setShowOutside(false);
      send(announce);
    },
    [send],
  );

  // Coming back with a filled fridge: fetch the results straight away.
  const started = useRef(false);
  useEffect(() => {
    if (!hydrated || started.current) return;
    started.current = true;
    if (hasItems) send();
  }, [hydrated, hasItems, send]);

  // "Add ingredients" on the Fridge screen links here with #add.
  useEffect(() => {
    if (hydrated && window.location.hash === "#add") document.getElementById("ingredient-search")?.focus();
  }, [hydrated]);

  // Live preview for the slider's top end and the Filters sheet count; the list itself waits for a commit.
  const preview = useCallback(
    (c: Constraints, r: Range = ANY_PRICE) =>
      rank({
        recipes: RECIPES, fridge, staples: new Set(staples ?? []), byId: INGREDIENTS_BY_ID, constraints: c,
        offers: OFFERS, stores: STORES, today: today ?? "", sort, range: r,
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

  function add(ingredient: Ingredient) {
    addToFridge(ingredient.id, ingredient.defaultQuantity);
    setAnnouncement(`Added ${spokenAmount(ingredient.defaultQuantity, ingredient)}.`);
  }

  function remove(ingredient: Ingredient) {
    const previous = fridgeStore.get();
    removeFromFridge(ingredient.id);
    setAnnouncement(`Removed ${ingredient.name.toLowerCase()}.`);
    offerUndo(`Removed ${ingredient.name.toLowerCase()}.`, previous);
  }

  function clear() {
    const previous = fridgeStore.get();
    const count = Object.keys(previous).length;
    fridgeStore.set({});
    setAnnouncement(`Removed all ${plural(count, "ingredient", "ingredients")}.`);
    offerUndo(`Removed ${plural(count, "ingredient", "ingredients")}.`, previous);
  }

  const card = (r: Ranked, withMatch: boolean) => (
    <li key={r.match.recipe.id} data-flip={r.match.recipe.id} className="reveal scroll-fx">
      <RecipeCard recipe={r.match.recipe} match={withMatch ? r.match : null} completion={r.completion} />
    </li>
  );

  const toolbarButton =
    "flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-control border-2 border-border bg-bg px-2 font-semibold hover:border-ink";
  const remaining = result ? result.total - result.items.length : 0;

  return (
    <>
      {/* Scrolls away with a fade and slight shrink, Apple-style (hero-fx in globals.css, decision D-23). */}
      <header className={`hero-fx transition-[padding] duration-200 ease-out ${committed ? "pt-6" : "pt-[10vh]"}`}>
        <p className="text-label font-semibold tracking-[0.2em] text-accent uppercase">Cooly</p>
        <h1 className={`mt-2 font-serif ${committed ? "text-title" : "text-[2.75rem] leading-[1.05]"}`}>What are we cooking?</h1>
        {!committed && (
          <p className="mt-3 max-w-[30ch] text-ink-muted">
            Tell us what&apos;s in your fridge. We&apos;ll show what you can cook now and what the rest costs.
          </p>
        )}
      </header>

      {/*
        While a search is on its way the controls are inactive (Nielsen #1: the system is busy).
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
        className={`scroll-fx mt-6 rounded-card border border-line bg-surface px-4 pt-1 pb-4 transition-opacity duration-150 ${loading ? "pointer-events-none opacity-60" : ""}`}
      >
        {hydrated && (
          <PriceRange
            limitCents={limitCents}
            mostExpensiveCents={maxCents}
            value={range}
            onCommit={(next) => {
              priceRangeStore.set(next);
              search();
            }}
            examplePrices={PRICES_ARE_EXAMPLES}
          />
        )}

        <div className="mt-5">
          <IngredientSearch fridge={fridge} onAdd={add} onRemove={remove} onClear={clear} onCommit={() => search()} />
        </div>

        <div className="mt-3 flex gap-2">
          <FilterSheet
            trigger={
              <button type="button" className={toolbarButton}>
                <List size={20} aria-hidden="true" className="shrink-0" />
                Filters
                {filterCount > 0 && <span className="font-mono text-accent">· {filterCount}</span>}
              </button>
            }
            open={filtersOpen}
            onOpenChange={setFiltersOpen}
            value={constraints}
            onApply={(next) => {
              constraintsStore.set(next);
              search((r) => `Filters applied. ${plural(r.total, "recipe matches", "recipes match")}.`);
            }}
            countFor={(draft) => preview(draft, range).ranked.length}
          />
          <SortSheet
            trigger={
              <button type="button" className={toolbarButton}>
                <ArrowsDownUp size={20} aria-hidden="true" className="shrink-0" />
                <span className="truncate">
                  <span className="sr-only">Sort: </span>
                  {sortOption.short}
                </span>
              </button>
            }
            open={sortOpen}
            onOpenChange={setSortOpen}
            value={sort}
            onChange={(next) => {
              sortStore.set(next);
              search(() => `Sorted by ${SORT_OPTIONS.find((o) => o.id === next)!.label.toLowerCase()}.`);
            }}
          />
        </div>
      </div>

      {committed && (
        <div ref={listRef} aria-busy={loading || !result} className="mt-10">
          {loading && (
            // Visible status for the 0.5 s wait (Nielsen #1); the skeleton only when there's nothing to show yet.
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
                    search();
                  }}
                />
              ) : !hasItems ? (
                <section aria-labelledby="popular-title">
                  <h2 id="popular-title" className="scroll-fx font-serif text-2xl">
                    {sort === "recommended" ? "Popular recipes" : "All recipes"}
                  </h2>
                  <p className="mt-1 text-secondary text-ink-muted">Add what you have, and these turn into recipes you can cook now.</p>
                  <ul className="mt-4 flex flex-col gap-3">{result.items.map((r) => card(r, false))}</ul>
                </section>
              ) : (
                <>
                  <p className="scroll-fx font-serif text-xl">{summary(result.counts, range)}</p>
                  {STATUS_ORDER.map((status) => {
                    const list = result.items.filter((r) => r.match.status === status);
                    // A list whose recipes are all on later pages appears once "Show more" reaches it.
                    if (list.length === 0 && result.counts[status] > 0) return null;
                    return (
                      <section key={status} aria-labelledby={`list-${status}`} className="mt-8">
                        <h2 id={`list-${status}`} className="scroll-fx flex items-center gap-2 text-lg font-bold">
                          <StatusMark status={status} size={18} decorative />
                          {STATUS_LABEL[status]}{" "}
                          <span className="font-mono font-normal text-ink-muted">({result.counts[status]})</span>
                        </h2>
                        {list.length === 0 ? (
                          <p className="mt-2 text-secondary text-ink-muted">None right now.</p>
                        ) : (
                          <ul className="mt-3 flex flex-col gap-3">{list.map((r) => card(r, true))}</ul>
                        )}
                      </section>
                    );
                  })}
                </>
              )}

              {result.total > 0 && (
                <div className="mt-6">
                  <p className="text-secondary text-ink-muted">
                    Showing {result.items.length} of {plural(result.total, "recipe", "recipes")}
                  </p>
                  {remaining > 0 && (
                    <button
                      type="button"
                      onClick={showMore}
                      aria-disabled={loadingMore}
                      className={`mt-2 min-h-12 w-full rounded-control border-2 border-accent px-4 font-semibold text-accent hover:bg-accent hover:text-on-accent ${
                        loadingMore ? "opacity-60" : ""
                      }`}
                    >
                      {loadingMore ? "Loading more recipes…" : `Show ${Math.min(PAGE_SIZE, remaining)} more`}
                    </button>
                  )}
                </div>
              )}

              {result.outside.length > 0 && (
                // Nothing is hidden silently (Nielsen #1, CLAUDE.md 9.5).
                <section aria-label="Outside your price range" className="mt-8 border-t border-line pt-4">
                  <button
                    type="button"
                    aria-expanded={showOutside}
                    onClick={() => setShowOutside(!showOutside)}
                    className="min-h-11 rounded-control text-left font-semibold text-accent underline underline-offset-4"
                  >
                    {showOutside ? "Hide" : "Show"} {plural(result.outside.length, "recipe", "recipes")} outside{" "}
                    {formatEUR(range.minCents)} – {formatEUR(range.maxCents ?? limitCents)}
                  </button>
                  {showOutside && <ul className="mt-3 flex flex-col gap-3">{result.outside.map((r) => card(r, hasItems))}</ul>}
                </section>
              )}

              <p className="mt-10 text-secondary text-ink-muted">
                Basics you always have (set in Settings) aren&apos;t counted. Recipes, amounts and prices are example data for now.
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

/** Placeholder cards while the first page loads (CLAUDE.md section 10: skeletons for waits over 300 ms). */
function Skeleton() {
  return (
    <ul aria-hidden="true" className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <li key={i} className="rounded-card border border-line bg-surface p-4">
          <div className="h-4 w-24 rounded bg-sunken" />
          <div className="mt-3 h-6 w-3/4 rounded bg-sunken" />
          <div className="mt-2 h-4 w-1/2 rounded bg-sunken" />
          <div className="mt-4 h-11 w-36 rounded-control bg-sunken" />
        </li>
      ))}
    </ul>
  );
}

function NoResults({ text, action, onAction }: { text: string; action: string; onAction: () => void }) {
  return (
    <div className="rounded-card border border-line p-4">
      <p>{text}</p>
      <button type="button" onClick={onAction} className="mt-3 min-h-11 rounded-control border-2 border-accent px-4 font-semibold text-accent">
        {action}
      </button>
    </div>
  );
}
