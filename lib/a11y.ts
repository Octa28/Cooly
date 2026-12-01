"use client";

import { A11Y_KEY, DEFAULT_A11Y, type A11ySettings } from "@/lib/a11y-shared";
import { createLocalStore } from "@/lib/local-store";

export type { A11ySettings };

export const a11yStore = createLocalStore<A11ySettings>(A11Y_KEY, DEFAULT_A11Y, (raw) => {
  const r = (raw ?? {}) as Partial<A11ySettings>;
  return {
    textSize: [1, 2, 3, 4].includes(r.textSize as number) ? (r.textSize as A11ySettings["textSize"]) : 1,
    motion: r.motion === "reduce" || r.motion === "allow" ? r.motion : "system",
    highContrast: r.highContrast === true,
    underlineLinks: r.underlineLinks === true,
  };
});

export function applyA11y(s: A11ySettings, root: HTMLElement = document.documentElement) {
  root.dataset.textSize = String(s.textSize);
  root.classList.toggle("reduce-motion", s.motion === "reduce");
  root.classList.toggle("motion-allowed", s.motion === "allow");
  root.classList.toggle("high-contrast", s.highContrast);
  root.classList.toggle("underline-links", s.underlineLinks);
}

/** True when motion should be skipped: the user's Settings choice first, then the phone's setting. */
export function motionReduced(): boolean {
  const c = document.documentElement.classList;
  if (c.contains("reduce-motion")) return true;
  if (c.contains("motion-allowed")) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
