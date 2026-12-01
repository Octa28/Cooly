"use client";

import { useEffect, useRef } from "react";

/** How long the undo offer stays (CLAUDE.md section 10). Paused while hovered or focused. */
export const UNDO_MS = 5000;

let lastUndoId = 0;
/** A fresh id per offer, so a new offer restarts the toast's timer. */
export function nextUndoId(): number {
  return ++lastUndoId;
}

export interface UndoOffer {
  id: number;
  message: string;
  undo: () => void;
}

export function UndoToast({ offer, onDone }: { offer: UndoOffer | null; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!offer) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = (ms: number) => {
      timer = setTimeout(() => {
        // Don't pull the button away from someone who is about to press it.
        if (ref.current?.matches(":hover, :focus-within")) schedule(1500);
        else onDone();
      }, ms);
    };
    schedule(UNDO_MS);
    return () => clearTimeout(timer);
  }, [offer, onDone]);

  if (!offer) return null;

  return (
    <div
      ref={ref}
      // Floats just above the tab bar, inside the app frame, with the frame's 16 px side margins.
      className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)] left-1/2 z-40 flex w-[calc(min(100vw,430px)-2rem)] -translate-x-1/2 items-center justify-between gap-3 rounded-card border border-line bg-raised py-1.5 pr-1.5 pl-4 shadow-[0_8px_24px_rgb(14_20_23/0.12)] motion-safe:animate-[toast-in_180ms_ease-out]"
    >
      <p className="text-secondary font-medium">{offer.message}</p>
      <button
        type="button"
        onClick={() => {
          offer.undo();
          onDone();
        }}
        className="min-h-11 rounded-control px-4 font-semibold text-accent hover:bg-accent-soft"
      >
        Undo
      </button>
    </div>
  );
}
