"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "@phosphor-icons/react";
import type { ReactElement, ReactNode } from "react";

interface Props {
  /** The button that opens the sheet; focus goes back to it when the sheet closes. */
  trigger: ReactElement;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Sticky actions at the bottom, e.g. Reset and "Show 12 recipes". */
  footer?: ReactNode;
}

/**
 * Bottom sheet (CLAUDE.md section 10, screen 10). Radix Dialog gives the dialog semantics:
 * focus is trapped while open and returns to the button that opened it; Esc and a tap outside close it.
 */
export function Sheet({ trigger, open, onOpenChange, title, description, children, footer }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim motion-safe:animate-[fade-in_180ms_ease-out]" />
        <Dialog.Content
          // Same width as the app frame, so on a laptop the sheet rises out of the "phone", not the whole window.
          className="fixed bottom-0 left-1/2 z-50 flex max-h-[88dvh] w-full max-w-[430px] -translate-x-1/2 flex-col rounded-t-sheet bg-raised shadow-[0_-12px_40px_rgb(14_20_23/0.16)] motion-safe:animate-[sheet-in_220ms_cubic-bezier(0.2,0.8,0.2,1)]"
          // Without a description Radix warns; pass undefined explicitly when there is none.
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          <div aria-hidden="true" className="mx-auto mt-2 h-1 w-9 rounded-full bg-line" />
          <div className="flex items-center justify-between gap-4 py-1 pr-2 pl-5">
            <Dialog.Title className="text-title-2 font-semibold">{title}</Dialog.Title>
            <Dialog.Close className="grid size-11 place-items-center rounded-full text-ink-muted hover:bg-surface hover:text-ink">
              <X size={20} aria-hidden="true" />
              <span className="sr-only">Close</span>
            </Dialog.Close>
          </div>
          {description && <Dialog.Description className="px-5 text-secondary text-ink-muted">{description}</Dialog.Description>}
          <div className="overflow-y-auto px-5 pt-2 pb-4">{children}</div>
          {footer && (
            <div className="flex gap-3 border-t border-line px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
