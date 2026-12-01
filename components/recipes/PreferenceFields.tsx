"use client";

import { useId } from "react";
import { Check } from "@phosphor-icons/react";
import { chip } from "@/components/ui/styles";
import type { AllergenId, Constraints, Equipment } from "@/lib/types";
import { ALLERGENS, DIETS, EQUIPMENT } from "@/lib/user-state";

const toggle = <T,>(list: readonly T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

const legend = "text-body font-semibold";

/**
 * One choice as a chip. The real control is a native radio or checkbox (hidden visually, still
 * focusable), so keyboard and screen readers work as usual; the chip shows its state with a tick
 * as well as colour.
 */
function ChoiceChip({ type, name, label, checked, onChange }: { type: "radio" | "checkbox"; name?: string; label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="inline-flex cursor-pointer">
      <input type={type} name={name} checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        className={`${chip} peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent ${
          checked ? "bg-accent-soft ring-1 ring-accent ring-inset" : ""
        }`}
      >
        {checked && <Check size={14} weight="bold" aria-hidden="true" className="text-accent" />}
        {label}
      </span>
    </label>
  );
}

/** Diet, allergies and equipment: used by the Filters sheet and by Settings → Food preferences. */
export function PreferenceFields({ value: draft, onChange: setDraft }: { value: Constraints; onChange: (next: Constraints) => void }) {
  const dietName = useId();
  const have = draft.equipment ?? [];
  return (
    <div className="flex flex-col gap-7">
      <fieldset>
        <legend className={legend}>Diet</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {[{ id: null, label: "Anything" }, ...DIETS].map((d) => (
            <ChoiceChip
              key={d.id ?? "any"}
              type="radio"
              name={dietName}
              label={d.label}
              checked={draft.diet === d.id}
              onChange={() => setDraft({ ...draft, diet: d.id })}
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={legend}>Allergies and intolerances</legend>
        <p className="mt-1 text-secondary text-ink-muted">Recipes with these are never shown.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {ALLERGENS.map((a) => (
            <ChoiceChip
              key={a.id}
              type="checkbox"
              label={a.label}
              checked={draft.allergens.includes(a.id)}
              onChange={() => setDraft({ ...draft, allergens: toggle<AllergenId>(draft.allergens, a.id) })}
            />
          ))}
        </div>
        <p className="mt-3 text-label text-ink-muted">
          Cooly is a helper, not a safety tool. Always check food labels; recipe matches are not a medical guarantee for
          allergies.
        </p>
      </fieldset>

      <fieldset>
        <legend className={legend}>Kitchen equipment</legend>
        <p className="mt-1 text-secondary text-ink-muted">Tick what you have, or leave all off to see every recipe.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {EQUIPMENT.map((e) => (
            <ChoiceChip
              key={e.id}
              type="checkbox"
              label={e.label}
              checked={have.includes(e.id)}
              onChange={() => {
                const next = toggle<Equipment>(have, e.id);
                setDraft({ ...draft, equipment: next.length ? next : null });
              }}
            />
          ))}
        </div>
      </fieldset>
    </div>
  );
}
