import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { A11yApplier } from "@/components/ui/A11yApplier";
import { TabBar } from "@/components/ui/TabBar";
import { A11Y_INLINE_SCRIPT } from "@/lib/a11y-shared";
import "./globals.css";

// The palette's one typeface (decision D-27). Variable font, so every weight from 400 to 800 is available.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Cooly",
  description: "Recipes from what's already in your fridge, for students on a budget.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0f12" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} antialiased`}
    >
      <head>
        {/* Applies Settings → Accessibility before the first paint, like next-themes does for the theme. */}
        <script dangerouslySetInnerHTML={{ __html: A11Y_INLINE_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <A11yApplier />
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-3"
          >
            Skip to content
          </a>
          <div className="mx-auto min-h-dvh max-w-xl pb-24">{children}</div>
          <TabBar />
        </ThemeProvider>
      </body>
    </html>
  );
}
