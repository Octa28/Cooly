"use client";

import { type ReactElement, useState } from "react";
import { PreferenceFields } from "@/components/recipes/PreferenceFields";
import { Sheet } from "@/components/ui/Sheet";
import { plural } from "@/lib/format";
import type { Constraints } from "@/lib/types";
import { NO_CONSTRAINTS } from "@/lib/user-state";

interface Props {
  trigger: ReactElement;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: Constraints;
  onApply: (next: Constraints) => void;
  /** Live count for the apply button: how many recipes these filters would show. */
  countFor: (draft: Constraints) => number;
}

/** Screen 10: allergies, diet and equipment. Changes apply only when you press "Show N recipes". */
export function FilterSheet({ trigger, open, onOpenChange, value, onApply, countFor }: Props) {
  const [draft, setDraft] = useState<Constraints>(value);
  const [wasOpen, setWasOpen] = useState(open);
  // Start from what's applied each time the sheet opens (React's "adjust state while rendering" pattern).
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
      title="Filters"
      footer={
        <>
          <button
            type="button"
            onClick={() => setDraft(NO_CONSTRAINTS)}
            className="min-h-12 rounded-control border-2 border-border px-4 font-semibold"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onOpenChange(false);
            }}
            className="min-h-12 flex-1 rounded-control bg-brand px-4 font-semibold text-on-brand"
          >
            {count === 0 ? "No recipes match" : `Show ${plural(count, "recipe", "recipes")}`}
          </button>
        </>
      }
    >
      <PreferenceFields value={draft} onChange={setDraft} />
    </Sheet>
  );
}
