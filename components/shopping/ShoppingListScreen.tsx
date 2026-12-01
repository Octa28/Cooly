"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { card, primaryButton, secondaryButton } from "@/components/ui/styles";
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
        <div className={`mt-8 p-5 ${card}`}>
          <p className="font-medium">Your list is empty.</p>
          <p className="mt-1 text-secondary text-ink-muted">Open a recipe and add what&apos;s missing.</p>
        </div>
        <Link href="/recipes" className={`mt-4 w-full ${primaryButton}`}>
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
      <p className="mt-1 text-secondary text-ink-muted tabular-nums">{plural(left.length, "item", "items")} left to buy</p>

      {/* Total first: it's the number people check. */}
      <div className={`mt-5 flex items-end justify-between p-5 ${card}`}>
        <div>
          <p className="text-secondary text-ink-muted">Total</p>
          <p className="text-title font-bold tabular-nums">{formatEUR(total)}</p>
        </div>
        <p className="text-right text-secondary text-ink-muted tabular-nums">
          {formatEUR(left.reduce((n, i) => n + lineCost(i), 0))} still to buy
        </p>
      </div>

      {stores.map((s) => {
        const storeTotal = s.items.reduce((n, i) => n + lineCost(i), 0);
        return (
          <section key={s.id} aria-labelledby={`store-${s.id}`} className="mt-7">
            <div className="flex items-baseline justify-between px-1">
              <h2 id={`store-${s.id}`} className="text-body font-semibold">
                {s.name}
              </h2>
              <p className="text-secondary text-ink-muted tabular-nums">{formatEUR(storeTotal)}</p>
            </div>
            <ul className={`mt-2 divide-y divide-line overflow-hidden ${card}`}>
              {s.items.map((item) => {
                const ingredient = getIngredient(item.ingredientId);
                const pack = ingredient.unit === "pcs" ? `${item.packQuantity} pcs` : formatAmount(item.packQuantity, ingredient);
                return (
                  <li key={`${item.storeId}-${item.ingredientId}-${list.indexOf(item)}`}>
                    <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2.5">
                      <input type="checkbox" checked={item.checked} onChange={() => toggle(item)} className="size-5 shrink-0 accent-accent" />
                      <span className={`flex-1 ${item.checked ? "text-ink-muted line-through" : "font-medium"}`}>
                        {ingredient.name}
                        <span className="block text-label font-normal text-ink-muted tabular-nums">
                          {item.packs} × {pack}
                        </span>
                      </span>
                      <span className={`tabular-nums ${item.checked ? "text-ink-muted line-through" : "font-medium"}`}>
                        {formatEUR(lineCost(item))}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <p className="mt-3 px-1 text-label text-ink-muted">
        {PRICES_ARE_EXAMPLES ? "Example prices, not checked in a store yet." : "Prices as they were when you added each item."}
      </p>

      {ticked > 0 && (
        <button type="button" onClick={clearTicked} className={`mt-6 w-full ${secondaryButton}`}>
          Clear {plural(ticked, "ticked item", "ticked items")}
        </button>
      )}

      <UndoToast key={undo?.id} offer={undo} onDone={clearUndo} />
    </>
  );
}
