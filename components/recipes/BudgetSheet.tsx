"use client";

import { type ReactElement, useState } from "react";
import { PriceRange } from "@/components/recipes/PriceRange";
import { Sheet } from "@/components/ui/Sheet";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { plural } from "@/lib/format";
import { ANY_PRICE, type PriceRange as Range } from "@/lib/recommender/ranking";

interface Props {
  trigger: ReactElement;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: Range;
  onApply: (next: Range) => void;
  limitCents: number;
  mostExpensiveCents: number;
  examplePrices: boolean;
  /** Live count for the apply button: how many recipes this range would show. */
  countFor: (draft: Range) => number;
}

/** The price slider and From/To fields, tucked into a sheet so the recipes stay above the fold. */
export function BudgetSheet({ trigger, open, onOpenChange, value, onApply, limitCents, mostExpensiveCents, examplePrices, countFor }: Props) {
  const [draft, setDraft] = useState<Range>(value);
  const [wasOpen, setWasOpen] = useState(open);
  // Start from what's applied each time the sheet opens.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(value);
  }
  const count = countFor(draft);

  return (
    <Sheet
      trigger={trigger}
      open={open}
      onOpenChange={onOpenChange}
      title="Budget"
      footer={
        <>
          <button type="button" onClick={() => setDraft(ANY_PRICE)} className={secondaryButton}>
            Any price
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onOpenChange(false);
            }}
            className={`flex-1 ${primaryButton}`}
          >
            {count === 0 ? "No recipes in this range" : `Show ${plural(count, "recipe", "recipes")}`}
          </button>
        </>
      }
    >
      <PriceRange
        limitCents={limitCents}
        mostExpensiveCents={mostExpensiveCents}
        value={draft}
        onCommit={setDraft}
        examplePrices={examplePrices}
      />
    </Sheet>
  );
}
