"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useTheme } from "next-themes";
import { useId, useState, useSyncExternalStore } from "react";
import { PreferenceFields } from "@/components/recipes/PreferenceFields";
import { card, secondaryButton } from "@/components/ui/styles";
import { a11yStore, type A11ySettings } from "@/lib/a11y";
import { getIngredient } from "@/lib/data";
import { ALL_STORES, constraintsStore, staplesStore } from "@/lib/user-state";

/** Pantry items people often never run out of; ticked ones count as always available (CLAUDE.md 9.4). */
const BASIC_CANDIDATES = ["salt", "pepper", "oil", "garlic", "soy-sauce", "curry-powder"];

const TEXT_SIZES: { id: A11ySettings["textSize"]; label: string }[] = [
  { id: 1, label: "Standard (16 px)" },
  { id: 2, label: "Large (20 px)" },
  { id: 3, label: "Larger (24 px)" },
  { id: 4, label: "Largest (28 px)" },
];

const MOTION: { id: A11ySettings["motion"]; label: string; hint: string }[] = [
  { id: "system", label: "Follow my phone", hint: "Uses your phone's reduce-motion setting" },
  { id: "reduce", label: "Reduce motion", hint: "Nothing slides or fades" },
  { id: "allow", label: "Allow motion", hint: "Short animations stay on" },
];

const THEMES = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "system", label: "Same as my phone" },
];

// Grouped lists, like a phone's own settings: a label above a soft card of rows.
const group = `mt-2 divide-y divide-line overflow-hidden ${card}`;
const row =
  "flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors duration-150 hover:bg-accent-soft";
const box = "size-5 shrink-0 accent-accent";
const sectionTitle = "font-display text-title-2 font-semibold";
const legend = "px-1 text-secondary font-semibold text-ink-muted";

// next-themes only knows the theme in the browser; this is false during server rendering.
const noSubscribe = () => () => {};
const useMounted = () =>
  useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );

/** Screen 09: appearance, accessibility, food preferences, basics, privacy and reset. Everything saves as you change it. */
export function SettingsScreen() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const a11y = a11yStore.useValue();
  const constraints = constraintsStore.useValue();
  const staples = staplesStore.useValue();
  const ids = { theme: useId(), size: useId(), motion: useId() };
  const [resetOpen, setResetOpen] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  if (!mounted || a11y === null || constraints === null || staples === null) {
    return <div aria-busy="true" className="mt-8 min-h-40" />;
  }

  const setA11y = (patch: Partial<A11ySettings>) => a11yStore.set({ ...a11y, ...patch });

  return (
    <>
      <p className="mt-1 text-secondary text-ink-muted">Changes save straight away.</p>

      <section aria-labelledby="appearance" className="mt-8">
        <h2 id="appearance" className={sectionTitle}>
          Appearance
        </h2>
        <fieldset className="mt-3">
          <legend className={legend}>Theme</legend>
          <div className={group}>
            {THEMES.map((t) => (
              <label key={t.id} className={row}>
                <input
                  type="radio"
                  name={ids.theme}
                  className={box}
                  checked={theme === t.id}
                  onChange={() => setTheme(t.id)}
                />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section aria-labelledby="accessibility" className="mt-10">
        <h2 id="accessibility" className={sectionTitle}>
          Accessibility
        </h2>

        <fieldset className="mt-3">
          <legend className={legend}>Text size</legend>
          <div className={group}>
            {TEXT_SIZES.map((t) => (
              <label key={t.id} className={row}>
                <input
                  type="radio"
                  name={ids.size}
                  className={box}
                  checked={a11y.textSize === t.id}
                  onChange={() => setA11y({ textSize: t.id })}
                />
                {t.label}
              </label>
            ))}
          </div>
          <p className="mt-2 px-1" aria-live="polite">
            <span className="block text-label text-ink-muted">Preview</span>
            Soften the onion and garlic in oil for 5 minutes.
          </p>
        </fieldset>

        <fieldset className="mt-6">
          <legend className={legend}>Motion</legend>
          <div className={group}>
            {MOTION.map((m) => (
              <label key={m.id} className={row}>
                <input
                  type="radio"
                  name={ids.motion}
                  className={box}
                  checked={a11y.motion === m.id}
                  onChange={() => setA11y({ motion: m.id })}
                />
                <span>
                  {m.label}
                  <span className="block text-secondary text-ink-muted">{m.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className={legend}>Reading</legend>
          <div className={group}>
            <label className={row}>
              <input
                type="checkbox"
                className={box}
                checked={a11y.highContrast}
                onChange={(e) => setA11y({ highContrast: e.target.checked })}
              />
              <span>
                High contrast
                <span className="block text-secondary text-ink-muted">Darker grey text and stronger outlines</span>
              </span>
            </label>
            <label className={row}>
              <input
                type="checkbox"
                className={box}
                checked={a11y.underlineLinks}
                onChange={(e) => setA11y({ underlineLinks: e.target.checked })}
              />
              <span>
                Always underline links
                <span className="block text-secondary text-ink-muted">Links don&apos;t rely on colour alone</span>
              </span>
            </label>
          </div>
        </fieldset>
      </section>

      <section aria-labelledby="food" className="mt-10">
        <h2 id="food" className={sectionTitle}>
          Food preferences
        </h2>
        <p className="mt-1 mb-4 text-secondary text-ink-muted">The same choices as Filters on the recipes screen.</p>
        <PreferenceFields value={constraints} onChange={(next) => constraintsStore.set(next)} />
      </section>

      <section aria-labelledby="basics" className="mt-10">
        <h2 id="basics" className={sectionTitle}>
          Basics I always have
        </h2>
        <p className="mt-1 text-secondary text-ink-muted">These count as always in your fridge, in any amount.</p>
        <fieldset className="mt-3">
          <legend className="sr-only">Basics I always have</legend>
          <div className={group}>
            {BASIC_CANDIDATES.map((id) => (
              <label key={id} className={row}>
                <input
                  type="checkbox"
                  className={box}
                  checked={staples.includes(id)}
                  onChange={(e) =>
                    staplesStore.set(e.target.checked ? [...staples, id] : staples.filter((s) => s !== id))
                  }
                />
                {getIngredient(id).name}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section aria-labelledby="privacy" className="mt-10">
        <h2 id="privacy" className={sectionTitle}>
          Your data
        </h2>
        <p className="mt-2 text-secondary text-ink-muted">
          Your fridge, shopping list, food preferences (including allergies) and these settings are saved only in this
          browser on this phone. Cooly doesn&apos;t send them anywhere and has no account for you.
        </p>

        <Dialog.Root open={resetOpen} onOpenChange={setResetOpen}>
          <Dialog.Trigger asChild>
            <button
              type="button"
              className="mt-4 min-h-12 w-full rounded-control px-4 font-semibold text-many ring-1 ring-line ring-inset hover:bg-surface"
            >
              Reset my data
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
            <Dialog.Content className="fixed top-1/3 left-1/2 z-50 w-[calc(min(100vw,430px)-2.5rem)] -translate-x-1/2 rounded-sheet bg-raised p-5 shadow-[0_12px_40px_rgb(14_20_23/0.16)]">
              <Dialog.Title className="text-title-2 font-semibold">Reset all your data?</Dialog.Title>
              <Dialog.Description className="mt-2">
                This empties your fridge and shopping list and clears your food preferences and settings. It can&apos;t
                be undone.
              </Dialog.Description>
              <div className="mt-5 flex gap-3">
                <Dialog.Close className={`flex-1 ${secondaryButton}`}>Keep my data</Dialog.Close>
                <button
                  type="button"
                  onClick={() => {
                    for (const store of ALL_STORES) store.reset();
                    a11yStore.reset();
                    setTheme("system");
                    setResetOpen(false);
                    setResetDone(true);
                  }}
                  className="min-h-12 flex-1 rounded-control bg-many px-4 font-semibold text-on-many"
                >
                  Reset everything
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <p aria-live="polite" className="mt-2 text-secondary">
          {resetDone && "Done. Everything is back to how it was on your first visit."}
        </p>
      </section>
    </>
  );
}
