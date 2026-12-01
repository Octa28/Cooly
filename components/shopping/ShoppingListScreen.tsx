"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { nextUndoId, type UndoOffer, UndoToast } from "@/components/ui/UndoToast";
import { getIngredient, PRICES_ARE_EXAMPLES, STORES } from "@/lib/data";
import { formatAmount, formatEUR, plural } from "@/lib/format";
import { type ShoppingItem, shoppingStore } from "@/lib/user-state";

const lineCost = (i: ShoppingItem) => i.packs * i.priceCents;

/** Screen 08: what to buy, per store, laid out like a receipt (CLAUDE.md 11.5). */
export function ShoppingListScreen() {
  const list = shoppingStore.useValue();
  const [undo, setUndo] = useState<UndoOffer | null>(null);
  const clearUndo = useCallback(() => setUndo(null), []);

  if (list === null) return <div aria-busy="true" className="mt-8 min-h-40" />;

  if (list.length === 0) {
    return (
      <>
        <p className="mt-8">Your list is empty. Open a recipe and add what&apos;s missing.</p>
        <Link
          href="/recipes"
          className="mt-6 flex min-h-12 w-full items-center justify-center rounded-control bg-brand px-4 font-semibold text-on-brand"
        >
          Go to recipes
        </Link>
      </>
    );
  }

  const stores = STORES.map((s) => ({ ...s, items: list.filter((i) => i.storeId === s.id) })).filter((s) => s.items.length);
  const total = list.reduce((n, i) => n + lineCost(i), 0);
  const left = list.filter((i) => !i.checked);
  const ticked = list.length - left.length;

  function toggle(item: ShoppingItem) {
    shoppingStore.set(list!.map((i) => (i === item ? { ...i, checked: !i.checked } : i)));
  }

  function clearTicked() {
    const previous = list!;
    shoppingStore.set(left);
    setUndo({ id: nextUndoId(), message: `Cleared ${plural(ticked, "item", "items")}.`, undo: () => shoppingStore.set(previous) });
  }

  return (
    <>
      <p className="mt-1 text-ink-muted">
        {plural(left.length, "item", "items")} left · <span className="font-mono">{formatEUR(left.reduce((n, i) => n + lineCost(i), 0))}</span>
      </p>

      <div className="mt-6 rounded-card border border-line bg-surface px-4 py-2">
        {stores.map((s, index) => {
          const storeTotal = s.items.reduce((n, i) => n + lineCost(i), 0);
          return (
            <section
              key={s.id}
              aria-labelledby={`store-${s.id}`}
              className={index > 0 ? "border-t-2 border-dashed border-border pt-2" : undefined}
            >
              <h2 id={`store-${s.id}`} className="py-2 font-bold">
                {s.name}
              </h2>
              <ul>
                {s.items.map((item) => {
                  const ingredient = getIngredient(item.ingredientId);
                  const pack = ingredient.unit === "pcs" ? `${item.packQuantity} pcs` : formatAmount(item.packQuantity, ingredient);
                  return (
                    <li key={`${item.storeId}-${item.ingredientId}-${list.indexOf(item)}`}>
                      <label className="flex min-h-12 cursor-pointer items-center gap-3 py-1">
                        <input type="checkbox" checked={item.checked} onChange={() => toggle(item)} className="size-6 shrink-0 accent-accent" />
                        <span className={`flex-1 ${item.checked ? "text-ink-muted line-through" : ""}`}>
                          {ingredient.name}
                          <span className="block font-mono text-label text-ink-muted">
                            {item.packs} × {pack}
                          </span>
                        </span>
                        <span className={`font-mono tabular-nums ${item.checked ? "text-ink-muted line-through" : ""}`}>
                          {formatEUR(lineCost(item))}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <p className="flex justify-between border-t border-line py-2 text-secondary">
                <span>{s.name} total</span>
                <span className="font-mono tabular-nums">{formatEUR(storeTotal)}</span>
              </p>
            </section>
          );
        })}
        <p className="flex justify-between border-t-2 border-border py-3 text-lg font-bold">
          <span>Total</span>
          <span className="font-mono tabular-nums">{formatEUR(total)}</span>
        </p>
      </div>

      <p className="mt-2 text-label text-ink-muted">
        {PRICES_ARE_EXAMPLES ? "Example prices, not checked in a store yet." : "Prices as they were when you added each item."}
      </p>

      {ticked > 0 && (
        <button
          type="button"
          onClick={clearTicked}
          className="mt-6 min-h-12 w-full rounded-control border-2 border-border px-4 font-semibold hover:border-ink"
        >
          Clear {plural(ticked, "ticked item", "ticked items")}
        </button>
      )}

      <UndoToast key={undo?.id} offer={undo} onDone={clearUndo} />
    </>
  );
}
