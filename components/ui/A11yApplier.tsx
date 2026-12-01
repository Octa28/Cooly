"use client";

import { useEffect } from "react";
import { a11yStore, applyA11y } from "@/lib/a11y";

/** Keeps the <html> classes in step with Settings → Accessibility while the app runs. */
export function A11yApplier() {
  const settings = a11yStore.useValue();
  useEffect(() => {
    if (settings) applyA11y(settings);
  }, [settings]);
  return null;
}
