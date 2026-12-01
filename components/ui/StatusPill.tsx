import type { Status } from "@/lib/types";

export const STATUS_LABEL: Record<Status, string> = {
  ready: "Ready to cook",
  few: "Missing a few",
  many: "Missing many",
};

// Solid palette colours with text chosen for contrast: white on green and red, ink on orange (all ≥ 4.5:1).
const STYLE: Record<Status, string> = {
  ready: "bg-ok text-on-ok",
  few: "bg-few text-on-few",
  many: "bg-many text-on-many",
};

/** Compact status badge: "Ready to cook" or "Missing 5". The words carry the meaning, the colour helps scanning. */
export function StatusPill({ status, missing }: { status: Status; missing: number }) {
  return (
    <span className={`inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-label font-semibold whitespace-nowrap ${STYLE[status]}`}>
      {missing === 0 ? "Ready to cook" : `Missing ${missing}`}
    </span>
  );
}
