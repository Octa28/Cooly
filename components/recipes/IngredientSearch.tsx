"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, MagnifyingGlass, Minus, Plus, WarningCircle, X } from "@phosphor-icons/react";
import { INGREDIENTS, RECIPES } from "@/lib/data";
import { field, primaryButton } from "@/components/ui/styles";
import { formatAmount, normalise, parseAmount, plural, QUANTITY_STEP, UNIT_WORD } from "@/lib/format";
import type { Fridge, Ingredient } from "@/lib/types";

const USAGE = new Map<string, number>();
for (const r of RECIPES) for (const item of r.ingredients) USAGE.set(item.id, (USAGE.get(item.id) ?? 0) + 1);

const STEPPER = "grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-accent-soft";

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
  /** Called once the amount is confirmed (decision D-28): picking a suggestion asks "How much?" first. */
  onAdd: (ingredient: Ingredient, quantity: number) => void;
  /** Recipes screen: the search is final (Enter, the arrow button, or focus leaving the search).
   *  Fridge screen: adding is done (the Done button, Enter on an empty field, or focus leaving).
   *  `explicit` is true for Enter and the arrow button: on Recipes those search even with an empty fridge (D-32). */
  onCommit: (explicit: boolean) => void;
  /** Recipes: tags for what's in the fridge under the field, the list below, the arrow button.
   *  Fridge: just the field (the fridge list is the page), the list above it, a Done button, focused at once. */
  variant?: "recipes" | "fridge";
  onRemove?: (ingredient: Ingredient) => void;
  onClear?: () => void;
}

/** Search field that adds ingredients as chips. ARIA 1.2 combobox with a listbox popup. */
export function IngredientSearch({ fridge, onAdd, onRemove, onClear, onCommit, variant = "recipes" }: Props) {
  const inFridge = variant === "fridge";
  // On the Fridge the field sits low on the screen, so pop-ups (suggestions, "How much?") open upwards.
  const POPUP = `absolute inset-x-0 z-20 ${inFridge ? "bottom-full mb-2" : "top-[3.5rem]"}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const amountId = useId();
  /** The ingredient picked from the list, waiting for its amount, and the amount as typed. */
  const [pending, setPending] = useState<{ ingredient: Ingredient; text: string } | null>(null);
  const [amountError, setAmountError] = useState(false);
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

  // Picking an ingredient moves focus to its amount, selected, so typing replaces the suggested pack size.
  const pendingId = pending?.ingredient.id;
  useEffect(() => {
    if (!pendingId) return;
    amountRef.current?.focus();
    amountRef.current?.select();
  }, [pendingId]);

  function changeQuery(value: string) {
    if (pending) setPending(null); // typing a new name drops the one waiting for an amount
    setQuery(value);
    setOpen(true);
    // While typing, the best match is pre-selected so Enter adds it straight away.
    setActive(value.trim() ? 0 : -1);
  }

  /** Picking a suggestion doesn't add it yet: it asks how much you have, starting from a typical pack. */
  function choose(index: number) {
    const option = options[index];
    if (!option) return;
    setPending({ ingredient: option.ingredient, text: String(option.ingredient.defaultQuantity) });
    setAmountError(false);
    setQuery("");
    setActive(-1);
    setOpen(false); // the list closes; it opens again as soon as the next ingredient is typed
  }

  function confirmAmount() {
    if (!pending) return;
    const quantity = parseAmount(pending.text);
    if (quantity === null) {
      setAmountError(true); // keep what was typed so it can be fixed
      amountRef.current?.focus();
      return;
    }
    onAdd(pending.ingredient, quantity);
    setPending(null);
    setAmountError(false);
    inputRef.current?.focus(); // ready for the next ingredient
    if (!inFridge) onCommit(false); // Recipes: the lists update as you add
  }

  function cancelAmount() {
    setPending(null);
    setAmountError(false);
    inputRef.current?.focus();
  }

  function stepAmount(direction: 1 | -1) {
    if (!pending) return;
    const step = QUANTITY_STEP[pending.ingredient.unit];
    const current = parseAmount(pending.text) ?? pending.ingredient.defaultQuantity;
    const next = current + direction * step;
    if (next <= 0) return;
    setPending({ ...pending, text: String(Math.round(next * 10) / 10) });
    setAmountError(false);
  }

  /**
   * Removing a chip keeps focus on the chips, not the search field, so a phone's keyboard doesn't pop up (D-30).
   * Focus moves to the next chip's remove button, or the previous one, or the search area itself when none are left.
   */
  function removeChip(ingredient: Ingredient) {
    const ids = items.map((i) => i.id);
    const at = ids.indexOf(ingredient.id);
    const neighbour = ids[at + 1] ?? ids[at - 1];
    onRemove?.(ingredient);
    requestAnimationFrame(() => {
      const next = neighbour ? rootRef.current?.querySelector<HTMLElement>(`[data-remove="${neighbour}"]`) : null;
      (next ?? rootRef.current)?.focus();
    });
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
          choose(active); // asks for the amount; adding (and searching) waits for that
          break;
        }
        setOpen(false);
        onCommit(true);
        break;
      case ",":
        if (query.trim()) {
          e.preventDefault();
          if (options[active]) choose(active);
        }
        break;
      case "Escape":
        if (showList) setOpen(false);
        else if (inFridge && !query) onCommit(false); // a second Escape closes the Fridge's search bar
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
      ref={rootRef}
      // Focus lands here after the last chip is removed (removeChip); it is never a Tab stop.
      tabIndex={-1}
      className="relative outline-none"
      onBlur={(e) => {
        // Focus moved somewhere outside the search (not to a chip's remove button, a suggestion or the amount).
        // An amount that wasn't confirmed is dropped: nothing is added without "Add".
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setPending(null);
          setAmountError(false);
          onCommit(false); // just leaving the field never starts a search on its own
        }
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
            onCommit(true);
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
                  data-remove={i.id}
                  onClick={() => removeChip(i)}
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
              requestAnimationFrame(() => rootRef.current?.focus()); // not the field: no keyboard pop-up (D-30)
            }}
            className="h-9 rounded-full px-2 text-secondary font-semibold text-accent hover:underline"
          >
            Clear all
          </button>
        </div>
      )}

      {pending && (
        // "How much?" step (D-28). A group, not a dialog: focus stays inside the search, and Escape goes back to the field.
        // The key handler only catches Escape bubbling up from the controls inside; the group itself is never focused.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <div
          role="group"
          aria-labelledby={`${amountId}-title`}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              cancelAmount();
            }
          }}
          className={`${POPUP} rounded-card border border-line bg-raised p-4 shadow-[0_12px_32px_rgb(14_20_23/0.14)]`}
        >
          <p id={`${amountId}-title`} className="font-semibold">
            How {pending.ingredient.unit === "pcs" ? "many" : "much"} {pending.ingredient.name.toLowerCase()} do you have?
          </p>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex items-center rounded-full bg-surface">
              <button
                type="button"
                onClick={() => stepAmount(-1)}
                aria-label={`Less ${pending.ingredient.name.toLowerCase()}`}
                className={STEPPER}
              >
                <Minus size={18} aria-hidden="true" />
              </button>
              <label className="flex min-h-9 w-[5.5rem] items-center justify-center gap-0.5 rounded-full px-1 ring-accent focus-within:ring-2">
                <span className="sr-only">
                  Amount of {pending.ingredient.name.toLowerCase()} in {UNIT_WORD[pending.ingredient.unit]}
                </span>
                <input
                  ref={amountRef}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="done"
                  value={pending.text}
                  aria-invalid={amountError}
                  aria-describedby={amountError ? `${amountId}-error` : undefined}
                  onChange={(e) => {
                    setPending({ ...pending, text: e.target.value });
                    setAmountError(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      confirmAmount();
                    }
                  }}
                  className="w-full min-w-0 bg-transparent text-right font-medium tabular-nums outline-none"
                />
                <span aria-hidden="true" className="text-secondary text-ink-muted">
                  {pending.ingredient.unit === "pcs" ? "×" : pending.ingredient.unit}
                </span>
              </label>
              <button
                type="button"
                onClick={() => stepAmount(1)}
                aria-label={`More ${pending.ingredient.name.toLowerCase()}`}
                className={STEPPER}
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>
            <button type="button" onClick={confirmAmount} className={`ml-auto ${primaryButton}`}>
              Add
            </button>
          </div>
          {amountError && (
            <p id={`${amountId}-error`} className="mt-2 flex items-center gap-1 text-label">
              <WarningCircle size={16} weight="fill" aria-hidden="true" className="shrink-0 text-many" />
              Type a number above 0, like 200.
            </p>
          )}
          <button
            type="button"
            onClick={cancelAmount}
            className="mt-2 min-h-11 text-secondary font-semibold text-accent hover:underline"
          >
            Cancel
          </button>
        </div>
      )}

      <div
        id={listId}
        role="listbox"
        aria-label="Suggestions"
        hidden={!showList}
        className={`${POPUP} max-h-[min(60vh,420px)] overflow-y-auto rounded-card border border-line bg-raised p-1.5 shadow-[0_12px_32px_rgb(14_20_23/0.14)]`}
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
