// Shared class names, so buttons, chips and cards look the same on every screen.
// Colours come only from the design tokens in app/globals.css.

/** Solid, thumb-sized main action. */
export const primaryButton =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-primary px-5 font-semibold text-on-primary transition-[filter] duration-150 hover:brightness-110 active:brightness-95";

/** Quieter action on the page background: a filled surface, no outline. */
export const secondaryButton =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-surface px-5 font-semibold text-ink transition-colors duration-150 hover:bg-accent-soft";

/** Small pill for filters, sort and budget. 44 px tall for thumbs. */
export const chip =
  "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-surface px-3.5 text-secondary font-medium text-ink transition-colors duration-150 hover:bg-accent-soft";

/** Added to `chip` when it has something set, so the state shows without relying on colour alone (the label changes too). */
export const chipActive = "bg-accent-soft ring-1 ring-inset ring-accent";

/** Recipe cards and grouped lists: a soft surface fill, no outline. */
export const card = "rounded-card bg-surface";

/** Text field: filled, with a focus ring instead of a border. */
export const field =
  "rounded-control bg-surface outline-none ring-accent transition-shadow duration-150 focus-within:ring-2";

/** Section heading inside a screen. */
export const sectionTitle = "text-title-2 font-semibold";
