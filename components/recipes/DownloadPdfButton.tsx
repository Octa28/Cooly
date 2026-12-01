"use client";

import { FilePdf } from "@phosphor-icons/react";
import { secondaryButton } from "@/components/ui/styles";

/**
 * "Download as PDF" on a recipe (D-33). It opens the browser's print window on the print layout
 * (`@media print` in app/globals.css), where "Save as PDF" makes the file: CLAUDE.md section 7 asks
 * for print + window.print() rather than a PDF library. The hint says so, so the dialog isn't a surprise.
 */
export function DownloadPdfButton({ title }: { title: string }) {
  return (
    <div className="mt-6 print:hidden">
      <button
        type="button"
        aria-describedby="pdf-hint"
        onClick={() => {
          // The browser suggests the page title as the file name: "Pasta al pomodoro - Cooly recipe.pdf".
          const previous = document.title;
          document.title = `${title} - Cooly recipe`;
          window.addEventListener("afterprint", () => (document.title = previous), { once: true });
          window.print();
        }}
        className={`w-full ${secondaryButton}`}
      >
        <FilePdf size={20} aria-hidden="true" />
        Download as PDF
      </button>
      <p id="pdf-hint" className="mt-2 text-label text-ink-muted">
        Opens the print window. Choose “Save as PDF” as the printer.
      </p>
    </div>
  );
}
