"use client";

import Link from "next/link";
import { useState } from "react";
import { StatusPill } from "@/components/ui/StatusPill";
import { card, primaryButton } from "@/components/ui/styles";
import { getIngredient, INGREDIENTS_BY_ID, OFFERS, PRICES_ARE_EXAMPLES, storeName, STORES } from "@/lib/data";
import { formatAmount, formatEUR, plural, spokenAmount } from "@/lib/format";
import { visibleIngredients } from "@/lib/recommender/filters";
import { matchRecipe } from "@/lib/recommender/matching";
import { cheapestCompletion } from "@/lib/recommender/pricing";
import type { Recipe } from "@/lib/types";
import { useToday } from "@/lib/use-today";
import { addToShoppingList, constraintsStore, fridgeStore, NO_CONSTRAINTS, staplesStore } from "@/lib/user-state";

/** "You need" (with prices) and "You have" lists for one recipe, from the fridge in this browser. */
export function RecipeIngredients({ recipe }: { recipe: Recipe }) {
  const fridge = fridgeStore.useValue();
  const constraints = constraintsStore.useValue() ?? NO_CONSTRAINTS;
  const stapleList = staplesStore.useValue();
  const today = useToday();
  const [added, setAdded] = useState<number | null>(null);
  if (fridge === null || today === null || stapleList === null) return <div aria-busy="true" className="mt-8 min-h-40" />;

  const staples = new Set(stapleList);
  const match = matchRecipe(recipe, fridge, staples, INGREDIENTS_BY_ID, constraints);
  const have = match.items.filter((i) => i.state === "covered");
  const need = match.items.filter((i) => i.state !== "covered");
  const completion = cheapestCompletion(
    need.map((i) => ({ ingredientId: i.id, amount: i.missingAmount })),
    OFFERS,
    STORES,
    today,
  );
  const { shown, hiddenCount } = visibleIngredients(recipe, INGREDIENTS_BY_ID, constraints);
  const optional = shown.filter((i) => i.optional);
  const basics = shown.filter((i) => !i.optional && staples.has(i.id));

  const row = (id: string, amount: number, note?: string, price?: string) => {
    const ingredient = getIngredient(id);
    return (
      <li key={id} className="flex min-h-12 items-center justify-between gap-4 px-4 py-2.5">
        <span>
          {ingredient.name}
          {note && <span className="text-secondary text-ink-muted"> {note}</span>}
        </span>
        <span className="text-right text-secondary tabular-nums">
          <span aria-label={spokenAmount(amount, ingredient)} className="font-medium">
            {ingredient.unit === "pcs" ? `×${amount}` : formatAmount(amount, ingredient)}
          </span>
          {price && <span className="block text-ink-muted">{price}</span>}
        </span>
      </li>
    );
  };

  const list = "mt-3 divide-y divide-line overflow-hidden " + card;
  const heading = "text-body font-semibold";

  return (
    <>
      {/*
        Print only (the PDF, D-33): the whole ingredient list with amounts, the same way for everyone,
        not what this fridge is missing. Optional ingredients hidden for allergies stay hidden.
      */}
      <section aria-hidden="true" className="mt-6 hidden print:block">
        <h2 className={heading}>Ingredients</h2>
        <ul className="mt-2 list-disc pl-5">
          {shown.map((i) => {
            const ingredient = getIngredient(i.id);
            return (
              <li key={i.id}>
                {ingredient.name}{" "}
                <span className="tabular-nums">
                  {ingredient.unit === "pcs" ? `×${i.quantity}` : formatAmount(i.quantity, ingredient)}
                </span>
                {i.optional ? " (optional)" : staples.has(i.id) ? " (basic)" : ""}
              </li>
            );
          })}
        </ul>
        {hiddenCount > 0 && (
          <p className="mt-2 text-label">
            {plural(hiddenCount, "optional ingredient is", "optional ingredients are")} left out because of your allergies.
          </p>
        )}
      </section>

      <div className="print:hidden">
        <p className="mt-5 flex flex-wrap items-center gap-2 text-secondary text-ink-muted">
          <StatusPill status={match.status} missing={match.missingCount} />
          You have {match.haveCount} of {match.items.length}
        </p>

        {need.length > 0 && (
          <section aria-labelledby="need-title" className="mt-8">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="need-title" className={heading}>
                You need
              </h2>
              <p className="text-secondary text-ink-muted">
                <span className="text-body font-semibold text-ink tabular-nums">{formatEUR(completion.cents)}</span>{" "}
                {completion.storeId ? `at ${storeName(completion.storeId)}` : "across shops"}
              </p>
            </div>
            <ul className={list}>
              {need.map((i) => {
                const priced = completion.items.find((p) => p.ingredientId === i.id);
                const price = priced
                  ? `${formatEUR(priced.costCents)}${priced.packs > 1 ? ` (${priced.packs} packs)` : ""}${completion.storeId ? "" : ` · ${storeName(priced.storeId)}`}`
                  : "No price yet";
                const note = i.state === "partial" ? `(you have ${formatAmount(i.have, getIngredient(i.id))})` : undefined;
                return row(i.id, i.missingAmount, note, price);
              })}
            </ul>
            {PRICES_ARE_EXAMPLES && <p className="mt-2 text-label text-ink-muted">Example prices, not checked in a store yet.</p>}
            {/* The screen's main action. Only the user adds things to the list. */}
            {completion.items.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setAdded(
                    addToShoppingList(
                      completion.items.map((p) => ({
                        ingredientId: p.ingredientId,
                        storeId: p.storeId,
                        productName: p.productName,
                        packs: p.packs,
                        packQuantity: p.packQuantity,
                        priceCents: p.costCents / p.packs,
                      })),
                    ),
                  )
                }
                className={`mt-4 w-full ${primaryButton}`}
              >
                Add missing to shopping list
              </button>
            )}
            <p aria-live="polite" className="mt-2 text-secondary">
              {added !== null && (
                <>
                  Added {plural(added, "item", "items")} to your shopping list.{" "}
                  <Link href="/shopping-list" className="font-semibold text-accent">
                    Open shopping list
                  </Link>
                </>
              )}
            </p>
          </section>
        )}

        {have.length > 0 && (
          <section aria-labelledby="have-title" className="mt-8">
            <h2 id="have-title" className={heading}>
              You have
            </h2>
            <ul className={list}>{have.map((i) => row(i.id, i.needed))}</ul>
          </section>
        )}

        {(basics.length > 0 || optional.length > 0) && (
          <section aria-labelledby="extra-title" className="mt-8">
            <h2 id="extra-title" className={heading}>
              Also used
            </h2>
            <ul className={list}>
              {basics.map((i) => row(i.id, i.quantity, "(basic)"))}
              {optional.map((i) => row(i.id, i.quantity, "(optional)"))}
            </ul>
          </section>
        )}
        {hiddenCount > 0 && (
          <p className="mt-2 text-secondary text-ink-muted">
            {plural(hiddenCount, "optional ingredient is", "optional ingredients are")} hidden because of your allergies.
          </p>
        )}
      </div>
    </>
  );
}
