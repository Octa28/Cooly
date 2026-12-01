"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useTheme } from "next-themes";
import { useId, useState, useSyncExternalStore } from "react";
import { PreferenceFields } from "@/components/recipes/PreferenceFields";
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

const row = "flex min-h-12 cursor-pointer items-center gap-3 rounded-control px-1 hover:bg-accent-soft";
const box = "size-6 shrink-0 accent-accent";
const sectionTitle = "text-title-2 font-bold";
const legend = "mb-1 text-lg font-bold";

// next-themes only knows the theme in the browser; this is false during server rendering.
const noSubscribe = () => () => {};
const useMounted = () => useSyncExternalStore(noSubscribe, () => true, () => false);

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
      <p className="mt-1 text-ink-muted">Changes save straight away.</p>

      <section aria-labelledby="appearance" className="mt-8">
        <h2 id="appearance" className={sectionTitle}>
          Appearance
        </h2>
        <fieldset className="mt-2">
          <legend className="sr-only">Theme</legend>
          {THEMES.map((t) => (
            <label key={t.id} className={row}>
              <input type="radio" name={ids.theme} className={box} checked={theme === t.id} onChange={() => setTheme(t.id)} />
              {t.label}
            </label>
          ))}
        </fieldset>
      </section>

      <section aria-labelledby="accessibility" className="mt-10">
        <h2 id="accessibility" className={sectionTitle}>
          Accessibility
        </h2>

        <fieldset className="mt-3">
          <legend className={legend}>Text size</legend>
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
          <p className="mt-2 rounded-card border border-line bg-surface p-3" aria-live="polite">
            <span className="block text-label text-ink-muted">Preview</span>
            Soften the onion and garlic in oil for 5 minutes.
          </p>
        </fieldset>

        <fieldset className="mt-6">
          <legend className={legend}>Motion</legend>
          {MOTION.map((m) => (
            <label key={m.id} className={`${row} py-1`}>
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
        </fieldset>

        <fieldset className="mt-6">
          <legend className={legend}>Reading</legend>
          <label className={`${row} py-1`}>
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
          <label className={`${row} py-1`}>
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
        </fieldset>
      </section>

      <section aria-labelledby="food" className="mt-10">
        <h2 id="food" className={sectionTitle}>
          Food preferences
        </h2>
        <p className="mt-1 mb-3 text-secondary text-ink-muted">The same choices as Filters on the recipes screen.</p>
        <PreferenceFields value={constraints} onChange={(next) => constraintsStore.set(next)} />
      </section>

      <section aria-labelledby="basics" className="mt-10">
        <h2 id="basics" className={sectionTitle}>
          Basics I always have
        </h2>
        <p className="mt-1 text-secondary text-ink-muted">These count as always in your fridge, in any amount.</p>
        <fieldset className="mt-2 grid grid-cols-2 gap-x-3">
          <legend className="sr-only">Basics I always have</legend>
          {BASIC_CANDIDATES.map((id) => (
            <label key={id} className={row}>
              <input
                type="checkbox"
                className={box}
                checked={staples.includes(id)}
                onChange={(e) => staplesStore.set(e.target.checked ? [...staples, id] : staples.filter((s) => s !== id))}
              />
              {getIngredient(id).name}
            </label>
          ))}
        </fieldset>
      </section>

      <section aria-labelledby="privacy" className="mt-10">
        <h2 id="privacy" className={sectionTitle}>
          Your data
        </h2>
        <p className="mt-2">
          Your fridge, shopping list, food preferences (including allergies) and these settings are saved only in this
          browser on this phone. Cooly doesn&apos;t send them anywhere and has no account for you.
        </p>

        <Dialog.Root open={resetOpen} onOpenChange={setResetOpen}>
          <Dialog.Trigger asChild>
            <button
              type="button"
              className="mt-4 min-h-12 w-full rounded-control border-2 border-many px-4 font-semibold text-many"
            >
              Reset my data
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
            <Dialog.Content className="fixed inset-x-5 top-1/3 z-50 mx-auto max-w-md rounded-card bg-bg p-5 shadow-[0_8px_32px_rgb(0_0_0/0.18)]">
              <Dialog.Title className="text-title-2 font-semibold">Reset all your data?</Dialog.Title>
              <Dialog.Description className="mt-2">
                This empties your fridge and shopping list and clears your food preferences and settings. It can&apos;t be
                undone.
              </Dialog.Description>
              <div className="mt-5 flex gap-3">
                <Dialog.Close className="min-h-12 flex-1 rounded-control border-2 border-border px-4 font-semibold">Keep my data</Dialog.Close>
                <button
                  type="button"
                  onClick={() => {
                    for (const store of ALL_STORES) store.reset();
                    a11yStore.reset();
                    setTheme("system");
                    setResetOpen(false);
                    setResetDone(true);
                  }}
                  className="min-h-12 flex-1 rounded-control bg-many px-4 font-semibold text-bg"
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
