// Shared by the server layout (inline script) and the client store, so no "use client" here.

/** Settings → Accessibility. Applied as classes on <html>, so every screen follows them. */
export interface A11ySettings {
  /** 1–4: body text 17 / 20 / 24 / 28 px (CLAUDE.md 11.4). */
  textSize: 1 | 2 | 3 | 4;
  motion: "system" | "reduce" | "allow";
  highContrast: boolean;
  underlineLinks: boolean;
}

export const A11Y_KEY = "cooly:a11y:v1";
export const DEFAULT_A11Y: A11ySettings = { textSize: 1, motion: "system", highContrast: false, underlineLinks: false };

/**
 * Same as applyA11y, as a string for an inline <head> script, so the saved settings apply before
 * the first paint (no flash of small text). Kept in sync with applyA11y by hand: change both.
 */
export const A11Y_INLINE_SCRIPT = `try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(A11Y_KEY)})||"{}"),d=document.documentElement;if([1,2,3,4].indexOf(s.textSize)>-1)d.dataset.textSize=String(s.textSize);if(s.motion==="reduce")d.classList.add("reduce-motion");if(s.motion==="allow")d.classList.add("motion-allowed");if(s.highContrast===true)d.classList.add("high-contrast");if(s.underlineLinks===true)d.classList.add("underline-links")}catch(e){}`;
