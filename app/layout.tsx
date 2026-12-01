import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { A11yApplier } from "@/components/ui/A11yApplier";
import { TabBar } from "@/components/ui/TabBar";
import { A11Y_INLINE_SCRIPT } from "@/lib/a11y-shared";
import "./globals.css";

// Inter (the palette's typeface) for reading; Plus Jakarta Sans, a warm rounded sans, for titles only.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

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
      className={`${inter.variable} ${jakarta.variable} antialiased`}
    >
      <head>
        {/* Applies Settings → Accessibility before the first paint, like next-themes does for the theme. */}
        <script dangerouslySetInnerHTML={{ __html: A11Y_INLINE_SCRIPT }} />
      </head>
      {/* Browser extensions (e.g. video speed controllers) add classes to <body> before React loads; ignore that mismatch. */}
      <body className="min-h-dvh" suppressHydrationWarning>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <A11yApplier />
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-raised focus:px-4 focus:py-3"
          >
            Skip to content
          </a>
          {/*
            The app frame: full width on phones; on wider screens a 430 px column on the backdrop,
            like a phone, with the tab bar, sheets and toasts kept inside it.
          */}
          <div className="relative mx-auto min-h-dvh w-full max-w-[430px] bg-bg pb-[calc(6rem+env(safe-area-inset-bottom))] min-[481px]:border-x min-[481px]:border-line min-[481px]:shadow-[0_0_48px_rgb(14_20_23/0.08)] print:max-w-none print:border-0 print:pb-0 print:shadow-none">
            {children}
          </div>
          <TabBar />
        </ThemeProvider>
      </body>
    </html>
  );
}
