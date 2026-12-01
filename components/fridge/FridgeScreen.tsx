"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Minus, Plus, WarningCircle, X } from "@phosphor-icons/react";
import { nextUndoId, type UndoOffer, UndoToast } from "@/components/ui/UndoToast";
import { getIngredient, INGREDIENTS } from "@/lib/data";
import { formatAmount, plural, spokenAmount } from "@/lib/format";
import type { Fridge, Ingredient, Unit } from "@/lib/types";
import { fridgeStore } from "@/lib/user-state";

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

  if (fridge === null) return <div aria-busy="true" className="mt-8 min-h-40" />;

  const ids = Object.keys(fridge);
  const groups = CATEGORY_ORDER.map((category) => ({
    category,
    items: ids.map(getIngredient).filter((i) => i.category === category).sort((a, b) => a.name.localeCompare(b.name)),
  })).filter((g) => g.items.length > 0);

  function setAmount(ingredient: Ingredient, quantity: number) {
    const previous = fridgeStore.get();
    if (quantity <= 0) {
      const next: Fridge = { ...previous };
      delete next[ingredient.id];
      fridgeStore.set(next);
      setAnnouncement(`Removed ${ingredient.name.toLowerCase()}.`);
      setUndo({ id: nextUndoId(), message: `Removed ${ingredient.name.toLowerCase()}.`, undo: () => fridgeStore.set(previous) });
      return;
    }
    fridgeStore.set({ ...previous, [ingredient.id]: quantity });
    setAnnouncement(spokenAmount(quantity, ingredient));
  }

  return (
    <>
      <p className="mt-1 text-ink-muted">{ids.length === 0 ? "Nothing yet." : plural(ids.length, "item", "items")}</p>

      {ids.length === 0 ? (
        <p className="mt-8">Your fridge is empty. Add a few things you have, like pasta or eggs.</p>
      ) : (
        groups.map((g) => (
          <section key={g.category} aria-labelledby={`cat-${g.category}`} className="mt-8">
            <h2 id={`cat-${g.category}`} className="text-label font-semibold tracking-wide text-ink-muted uppercase">
              {g.category}
            </h2>
            <ul className="mt-2">
              {g.items.map((i) => (
                <FridgeRow key={i.id} ingredient={i} quantity={fridge[i.id]} onChange={(q) => setAmount(i, q)} />
              ))}
            </ul>
          </section>
        ))
      )}

      {/* Primary action in the thumb zone, above the tab bar (CLAUDE.md section 10). */}
      <div className="sticky bottom-20 mt-10 bg-bg pt-3 pb-2">
        <Link
          href="/recipes#add"
          className="flex min-h-12 w-full items-center justify-center rounded-control bg-brand px-4 font-semibold text-on-brand"
        >
          Add ingredients
        </Link>
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <UndoToast key={undo?.id} offer={undo} onDone={clearUndo} />
    </>
  );
}

function FridgeRow({ ingredient, quantity, onChange }: { ingredient: Ingredient; quantity: number; onChange: (q: number) => void }) {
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

  const control = "grid size-11 shrink-0 place-items-center rounded-control border-2 border-border hover:border-ink";

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line py-2">
      <span className="min-w-0 flex-1 basis-28">{ingredient.name}</span>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onChange(quantity - step)} aria-label={`Less ${name}`} className={control}>
          <Minus size={18} aria-hidden="true" />
        </button>
        <label className="flex min-h-11 w-24 items-center gap-1 rounded-control border-2 border-border bg-surface px-2 focus-within:border-accent">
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
            className="w-full min-w-0 bg-transparent text-right outline-none"
          />
          <span aria-hidden="true" className="text-secondary text-ink-muted">
            {ingredient.unit === "pcs" ? "×" : ingredient.unit}
          </span>
        </label>
        <button type="button" onClick={() => onChange(quantity + step)} aria-label={`More ${name}`} className={control}>
          <Plus size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onChange(0)}
          aria-label={`Remove ${name}`}
          className="grid size-11 shrink-0 place-items-center rounded-control text-ink-muted hover:bg-accent-soft hover:text-ink"
        >
          <X size={20} aria-hidden="true" />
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
