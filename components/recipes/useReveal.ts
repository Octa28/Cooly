"use client";

import { type RefObject, useEffect } from "react";
import { motionReduced } from "@/lib/a11y";

/**
 * Reveals each `.reveal` element inside `container` once, as it scrolls into view: it fades in and
 * rises 8 px over 200 ms (styles in globals.css, decision D-16). With reduced motion everything
 * shows at once. Runs again whenever `key` changes, to pick up newly rendered cards.
 */
export function useReveal(container: RefObject<HTMLElement | null>, key: string) {
  useEffect(() => {
    const root = container.current;
    if (!root) return;
    const hidden = [...root.querySelectorAll<HTMLElement>(".reveal:not(.is-visible)")];
    if (motionReduced() || !("IntersectionObserver" in window)) {
      for (const el of hidden) el.classList.add("is-visible");
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-visible");
          observer.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -5% 0px" },
    );
    for (const el of hidden) observer.observe(el);
    return () => observer.disconnect();
  }, [container, key]);
}
