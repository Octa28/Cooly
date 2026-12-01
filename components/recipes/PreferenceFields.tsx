"use client";

import { useId } from "react";
import type { AllergenId, Constraints, Equipment } from "@/lib/types";
import { ALLERGENS, DIETS, EQUIPMENT } from "@/lib/user-state";

const toggle = <T,>(list: readonly T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

const row = "flex min-h-12 cursor-pointer items-center gap-3 rounded-control px-1 hover:bg-accent-soft";
const box = "size-6 shrink-0 accent-accent";
const legend = "mb-1 text-lg font-bold";

/** Diet, allergies and equipment: used by the Filters sheet and by Settings → Food preferences. */
export function PreferenceFields({ value: draft, onChange: setDraft }: { value: Constraints; onChange: (next: Constraints) => void }) {
  const dietName = useId();
  return (
    <>
      <fieldset>
        <legend className={legend}>Diet</legend>
        {[{ id: null, label: "No preference" }, ...DIETS].map((d) => (
          <label key={d.id ?? "any"} className={row}>
            <input
              type="radio"
              name={dietName}
              className={box}
              checked={draft.diet === d.id}
              onChange={() => setDraft({ ...draft, diet: d.id })}
            />
            {d.label}
          </label>
        ))}
      </fieldset>

      <fieldset className="mt-6">
        <legend className={legend}>Allergies and intolerances</legend>
        <p className="text-secondary text-ink-muted">Recipes with these are never shown.</p>
        <div className="mt-1 grid grid-cols-2 gap-x-3">
          {ALLERGENS.map((a) => (
            <label key={a.id} className={row}>
              <input
                type="checkbox"
                className={box}
                checked={draft.allergens.includes(a.id)}
                onChange={() => setDraft({ ...draft, allergens: toggle<AllergenId>(draft.allergens, a.id) })}
              />
              {a.label}
            </label>
          ))}
        </div>
        <p className="mt-2 text-secondary text-ink-muted">
          Cooly is a helper, not a safety tool. Always check food labels; recipe matches are not a medical guarantee for
          allergies.
        </p>
      </fieldset>

      <fieldset className="mt-6">
        <legend className={legend}>Kitchen equipment</legend>
        <p className="text-secondary text-ink-muted">Tick what you have. Leave all unticked to see recipes for any kitchen.</p>
        <div className="mt-1 grid grid-cols-2 gap-x-3">
          {EQUIPMENT.map((e) => {
            const have = draft.equipment ?? [];
            return (
              <label key={e.id} className={row}>
                <input
                  type="checkbox"
                  className={box}
                  checked={have.includes(e.id)}
                  onChange={() => {
                    const next = toggle<Equipment>(have, e.id);
                    setDraft({ ...draft, equipment: next.length ? next : null });
                  }}
                />
                {e.label}
              </label>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}
