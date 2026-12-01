"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, MagnifyingGlass, X } from "@phosphor-icons/react";
import { INGREDIENTS, RECIPES } from "@/lib/data";
import { field } from "@/components/ui/styles";
import { formatAmount, normalise, plural } from "@/lib/format";
import type { Fridge, Ingredient } from "@/lib/types";

const USAGE = new Map<string, number>();
for (const r of RECIPES) for (const item of r.ingredients) USAGE.set(item.id, (USAGE.get(item.id) ?? 0) + 1);

type Option = { ingredient: Ingredient; alias: string | null };

function score(ingredient: Ingredient, q: string): { score: number; alias: string | null } {
  let best = { score: 0, alias: null as string | null };
  [ingredient.name, ...ingredient.aliases].forEach((raw, k) => {
    const n = normalise(raw);
    let s = n.startsWith(q) ? 4 : n.split(/\s+/).some((w) => w.startsWith(q)) ? 3 : n.includes(q) ? 1 : 0;
    if (k > 0 && s) s -= 0.5; // the real name wins over an alias
    if (s > best.score) best = { score: s, alias: k > 0 ? raw : null };
  });
  return best;
}

/** Matching ingredients (up to 6) for what's been typed; nothing for an empty field. Recipes aren't suggested here. */
function buildOptions(query: string, fridge: Fridge): Option[] {
  const q = normalise(query);
  if (!q) return [];
  const ingredients = INGREDIENTS.filter((i) => !(i.id in fridge))
    .map((ingredient) => ({ ingredient, ...score(ingredient, q) }))
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (USAGE.get(b.ingredient.id) ?? 0) - (USAGE.get(a.ingredient.id) ?? 0) ||
        a.ingredient.name.localeCompare(b.ingredient.name),
    )
    .slice(0, 6)
    .map(({ ingredient, alias }) => ({ ingredient, alias }));
  return ingredients;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const q = normalise(query);
  const i = q ? normalise(text).indexOf(q) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <strong className="font-bold underline underline-offset-2">{text.slice(i, i + q.length)}</strong>
      {text.slice(i + q.length)}
    </>
  );
}

interface Props {
  fridge: Fridge;
  onAdd: (ingredient: Ingredient) => void;
  /** Recipes screen: the search is final (Enter, the arrow button, or focus leaving the search).
   *  Fridge screen: adding is done (the Done button, Enter on an empty field, or focus leaving). */
  onCommit: () => void;
  /** Recipes: tags for what's in the fridge under the field, the list below, the arrow button.
   *  Fridge: just the field (the fridge list is the page), the list above it, a Done button, focused at once. */
  variant?: "recipes" | "fridge";
  onRemove?: (ingredient: Ingredient) => void;
  onClear?: () => void;
}

/** Search field that adds ingredients as chips. ARIA 1.2 combobox with a listbox popup. */
export function IngredientSearch({ fridge, onAdd, onRemove, onClear, onCommit, variant = "recipes" }: Props) {
  const inFridge = variant === "fridge";
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const options = useMemo(() => buildOptions(query, fridge), [query, fridge]);
  const items = Object.keys(fridge).map((id) => INGREDIENTS.find((i) => i.id === id)!);
  // Suggestions only while something is typed.
  const showList = open && query.trim() !== "";

  // On the Fridge screen the field appears because "Add ingredients" was pressed: type straight away.
  useEffect(() => {
    if (inFridge) inputRef.current?.focus();
  }, [inFridge]);

  function changeQuery(value: string) {
    setQuery(value);
    setOpen(true);
    // While typing, the best match is pre-selected so Enter adds it straight away.
    setActive(value.trim() ? 0 : -1);
  }

  function choose(index: number) {
    const option = options[index];
    if (!option) return;
    onAdd(option.ingredient);
    setQuery("");
    setActive(-1);
    setOpen(false); // the list closes; it opens again as soon as the next ingredient is typed
    inputRef.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case "ArrowDown":
        if (!options.length) break;
        e.preventDefault();
        setOpen(true);
        setActive((a) => (a + 1) % options.length);
        break;
      case "ArrowUp":
        if (!showList || !options.length) break;
        e.preventDefault();
        setActive((a) => (a <= 0 ? options.length - 1 : a - 1));
        break;
      case "Enter":
        if (showList && active >= 0) {
          e.preventDefault();
          choose(active);
          if (inFridge) break; // on the Fridge, Enter adds and the field stays open for the next one
        } else setOpen(false);
        onCommit();
        break;
      case ",":
        if (query.trim()) {
          e.preventDefault();
          if (options[active]) choose(active);
        }
        break;
      case "Escape":
        if (showList) setOpen(false);
        else if (inFridge && !query) onCommit(); // a second Escape closes the Fridge's search bar
        else changeQuery("");
        break;
      case "Backspace":
        if (!query && items.length && onRemove && !inFridge) onRemove(items[items.length - 1]);
        break;
    }
  }

  const option = (o: Option, index: number) => (
    // Options are never focused: the keyboard stays in the combobox input (onKeyDown), as the ARIA pattern asks.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    <li
      key={o.ingredient.id}
      id={`${listId}-${index}`}
      role="option"
      aria-selected={index === active}
      // Keep focus in the field when picking with a mouse or finger.
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => choose(index)}
      onPointerMove={() => setActive(index)}
      className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-control px-3 ${
        index === active ? "bg-accent-soft ring-1 ring-accent ring-inset" : ""
      }`}
    >
      <span>
        <Highlight text={o.ingredient.name} query={query} />
        {o.alias && (
          <span className="text-ink-muted">
            {" "}
            (<Highlight text={o.alias} query={query} />)
          </span>
        )}
      </span>
      <span className="ml-auto text-secondary text-ink-muted">
        in {plural(USAGE.get(o.ingredient.id) ?? 0, "recipe", "recipes")}
      </span>
    </li>
  );

  return (
    <div
      className="relative"
      onBlur={(e) => {
        // Focus moved somewhere outside the search (not to a chip's remove button or a suggestion).
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onCommit();
      }}
    >
      {/* Mouse convenience only: tapping empty space in the bar focuses the field, which keyboard users reach directly. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        className={`flex min-h-[3.25rem] items-center gap-2 pr-1.5 pl-4 ${field}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) inputRef.current?.focus();
        }}
      >
        <MagnifyingGlass size={22} aria-hidden="true" className="shrink-0 text-ink-muted" />
        <input
          ref={inputRef}
          id="ingredient-search"
          type="text"
          role="combobox"
          aria-label="Add an ingredient you have"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint={inFridge ? "enter" : "search"}
          placeholder={inFridge ? "Type an ingredient, e.g. rice" : items.length ? "Add more ingredients" : "What's in your fridge?"}
          value={query}
          onChange={(e) => changeQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="min-h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-muted"
        />
        {/* An explicit way to finish: run the search (Recipes) or stop adding (Fridge). */}
        <button
          type="button"
          aria-label={inFridge ? "Done adding" : "Find recipes"}
          title={inFridge ? "Done adding" : "Find recipes"}
          onClick={() => {
            setOpen(false);
            onCommit();
          }}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-on-primary transition-[filter] duration-150 hover:brightness-110"
        >
          {inFridge ? <Check size={20} weight="bold" aria-hidden="true" /> : <ArrowRight size={20} weight="bold" aria-hidden="true" />}
        </button>
      </div>

      {!inFridge && items.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <ul aria-label="In your fridge" className="contents">
            {items.map((i) => (
              <li key={i.id} className="flex h-9 items-center rounded-full bg-accent-soft pl-3 text-secondary">
                <span className="font-medium">
                  {i.name}{" "}
                  <span className="font-normal text-ink-muted tabular-nums">
                    {i.unit === "pcs" ? `×${fridge[i.id]}` : formatAmount(fridge[i.id], i)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onRemove?.(i);
                    inputRef.current?.focus();
                  }}
                  aria-label={`Remove ${i.name.toLowerCase()}`}
                  className="grid size-9 place-items-center rounded-full text-ink-muted hover:text-ink"
                >
                  <X size={14} weight="bold" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              onClear?.();
              inputRef.current?.focus();
            }}
            className="h-9 rounded-full px-2 text-secondary font-semibold text-accent hover:underline"
          >
            Clear all
          </button>
        </div>
      )}

      <div
        id={listId}
        role="listbox"
        aria-label="Suggestions"
        hidden={!showList}
        // On the Fridge the field sits low on the screen, so suggestions open upwards.
        className={`absolute inset-x-0 z-20 ${inFridge ? "bottom-full mb-2" : "top-[3.5rem]"} max-h-[min(60vh,420px)] overflow-y-auto rounded-card border border-line bg-raised p-1.5 shadow-[0_12px_32px_rgb(14_20_23/0.14)]`}
      >
        {options.length > 0 && (
          <ul role="group" aria-label="Ingredients">
            <li role="presentation" className="px-3 pt-2 pb-1 text-label font-semibold text-ink-muted">
              Ingredients
            </li>
            {options.map((o, index) => option(o, index))}
          </ul>
        )}
        {options.length === 0 && (
          <p className="px-3 py-3 text-ink-muted">No ingredient called “{query.trim()}”. Try another word.</p>
        )}
      </div>
    </div>
  );
}
