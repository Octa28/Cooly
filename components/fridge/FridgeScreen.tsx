"use client";

import { useCallback, useRef, useState } from "react";
import { Minus, Plus, WarningCircle, X } from "@phosphor-icons/react";
import { card, primaryButton } from "@/components/ui/styles";
import { nextUndoId, type UndoOffer, UndoToast } from "@/components/ui/UndoToast";
import { IngredientSearch } from "@/components/recipes/IngredientSearch";
import { getIngredient, INGREDIENTS } from "@/lib/data";
import { formatAmount, plural, spokenAmount } from "@/lib/format";
import type { Fridge, Ingredient, Unit } from "@/lib/types";
import { addToFridge, fridgeStore } from "@/lib/user-state";

/** How much one tap on − or + changes, per unit. */
const STEP: Record<Unit, number> = { g: 50, ml: 100, pcs: 1 };
const UNIT_WORD: Record<Unit, string> = { g: "grams", ml: "millilitres", pcs: "pieces" };

/** Categories in the order they appear in data/ingredients.json (vegetables before tins, and so on). */
const CATEGORY_ORDER = [...new Set(INGREDIENTS.map((i) => i.category))];

/** Screen 04: what's in the fridge, grouped by category, with amounts you can change. */
export function FridgeScreen() {
  const fridge = fridgeStore.useValue();
  const [undo, setUndo] = useState<UndoOffer | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const clearUndo = useCallback(() => setUndo(null), []);
  // "Add ingredients" turns into a search bar in the same spot, so adding never leaves this screen.
  const [adding, setAdding] = useState(false);
  const actionRef = useRef<HTMLDivElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);

  if (fridge === null) return <div aria-busy="true" className="mt-8 min-h-40" />;

  const ids = Object.keys(fridge);
  const groups = CATEGORY_ORDER.map((category) => ({
    category,
    items: ids
      .map(getIngredient)
      .filter((i) => i.category === category)
      .sort((a, b) => a.name.localeCompare(b.name)),
  })).filter((g) => g.items.length > 0);

  function setAmount(ingredient: Ingredient, quantity: number) {
    const previous = fridgeStore.get();
    if (quantity <= 0) {
      const next: Fridge = { ...previous };
      delete next[ingredient.id];
      fridgeStore.set(next);
      setAnnouncement(`Removed ${ingredient.name.toLowerCase()}.`);
      setUndo({
        id: nextUndoId(),
        message: `Removed ${ingredient.name.toLowerCase()}.`,
        undo: () => fridgeStore.set(previous),
      });
      return;
    }
    fridgeStore.set({ ...previous, [ingredient.id]: quantity });
    setAnnouncement(spokenAmount(quantity, ingredient));
  }

  function add(ingredient: Ingredient) {
    addToFridge(ingredient.id, ingredient.defaultQuantity);
    setAnnouncement(`Added ${spokenAmount(ingredient.defaultQuantity, ingredient)}.`);
  }

  function stopAdding() {
    // Done, Enter or Escape keep focus here, so it goes back to the button; tapping elsewhere leaves focus where it went.
    const focusWasHere = actionRef.current?.contains(document.activeElement) ?? false;
    setAdding(false);
    if (focusWasHere) requestAnimationFrame(() => addButtonRef.current?.focus());
  }

  return (
    <>
      <p className="mt-1 text-secondary text-ink-muted tabular-nums">
        {ids.length === 0 ? "Nothing yet" : plural(ids.length, "item", "items")}
      </p>

      {ids.length === 0 ? (
        <div className={`mt-8 p-5 ${card}`}>
          <p className="font-medium">Your fridge is empty.</p>
          <p className="mt-1 text-secondary text-ink-muted">Add a few things you have, like pasta or eggs.</p>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.category} aria-labelledby={`cat-${g.category}`} className="mt-7">
            <h2 id={`cat-${g.category}`} className="px-1 text-secondary font-semibold text-ink-muted">
              {g.category}
            </h2>
            <ul className={`mt-2 divide-y divide-line overflow-hidden ${card}`}>
              {g.items.map((i) => (
                <FridgeRow key={i.id} ingredient={i} quantity={fridge[i.id]} onChange={(q) => setAmount(i, q)} />
              ))}
            </ul>
          </section>
        ))
      )}

      {/* Main action in the thumb zone, just above the tab bar. Pressed, it becomes the search bar. */}
      <div ref={actionRef} className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 mt-8 bg-bg pt-3 pb-3">
        {adding ? (
          <div className="origin-center motion-safe:animate-[bar-in_180ms_ease-out]">
            <IngredientSearch fridge={fridge} onAdd={add} onCommit={stopAdding} variant="fridge" />
          </div>
        ) : (
          <button ref={addButtonRef} type="button" onClick={() => setAdding(true)} className={`w-full ${primaryButton}`}>
            <Plus size={18} weight="bold" aria-hidden="true" />
            Add ingredients
          </button>
        )}
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <UndoToast key={undo?.id} offer={undo} onDone={clearUndo} />
    </>
  );
}

function FridgeRow({
  ingredient,
  quantity,
  onChange,
}: {
  ingredient: Ingredient;
  quantity: number;
  onChange: (q: number) => void;
}) {
  const step = STEP[ingredient.unit];
  const name = ingredient.name.toLowerCase();
  const [text, setText] = useState<string | null>(null); // null while not editing
  const [error, setError] = useState(false);
  const errorId = `${ingredient.id}-error`;

  function commit() {
    if (text === null) return;
    const n = Number(text.replace(",", "."));
    if (!/^\d+([.,]\d+)?$/.test(text.trim()) || !Number.isFinite(n)) {
      setError(true); // keep what was typed so it can be fixed
      return;
    }
    setError(false);
    setText(null);
    onChange(n);
  }

  const control = "grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-accent-soft";

  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2 pr-2 pl-4">
      <span className="min-w-0 flex-1 basis-24 font-medium">{ingredient.name}</span>
      <div className="flex items-center gap-1">
        {/* A pill stepper: − amount + */}
        <div className="flex items-center rounded-full bg-raised">
          <button
            type="button"
            onClick={() => onChange(quantity - step)}
            aria-label={`Less ${name}`}
            className={control}
          >
            <Minus size={18} aria-hidden="true" />
          </button>
          <label className="flex min-h-9 w-[4.5rem] items-center justify-center gap-0.5 rounded-full px-1 ring-accent focus-within:ring-2">
            <span className="sr-only">
              Amount of {name} in {UNIT_WORD[ingredient.unit]}
            </span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={text ?? String(quantity)}
              aria-invalid={error}
              aria-describedby={error ? errorId : undefined}
              onFocus={(e) => {
                setText(String(quantity));
                e.target.select();
              }}
              onChange={(e) => setText(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === "Enter") commit();
              }}
              className="w-full min-w-0 bg-transparent text-right font-medium tabular-nums outline-none"
            />
            <span aria-hidden="true" className="text-secondary text-ink-muted">
              {ingredient.unit === "pcs" ? "×" : ingredient.unit}
            </span>
          </label>
          <button
            type="button"
            onClick={() => onChange(quantity + step)}
            aria-label={`More ${name}`}
            className={control}
          >
            <Plus size={18} aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => onChange(0)}
          aria-label={`Remove ${name}`}
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-accent-soft hover:text-ink"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p id={errorId} className="flex basis-full items-center gap-1 text-label">
          <WarningCircle size={16} weight="fill" aria-hidden="true" className="shrink-0 text-many" />
          Type a number, like 200. You have {formatAmount(quantity, ingredient)} now.
        </p>
      )}
    </li>
  );
}
