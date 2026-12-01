"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Basket, Carrot, CookingPot, Gear } from "@phosphor-icons/react";

// Section 1.4: four global tabs, hidden during onboarding.
const TABS = [
  { href: "/fridge", label: "Fridge", Icon: Carrot },
  { href: "/recipes", label: "Recipes", Icon: CookingPot },
  { href: "/shopping-list", label: "Shopping list", Icon: Basket },
  { href: "/settings", label: "Settings", Icon: Gear },
] as const;

export function TabBar() {
  const pathname = usePathname();
  if (pathname.startsWith("/onboarding")) return null;

  return (
    // Pinned to the bottom of the 430 px app frame, not the whole browser width.
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-1/2 z-30 print:hidden w-full max-w-[430px] -translate-x-1/2 border-t border-line bg-bg min-[481px]:border-x"
    >
      <ul className="flex pb-[env(safe-area-inset-bottom)]">
        {TABS.map(({ href, label, Icon }) => {
          // "/" shows the recipes screen too.
          const current = pathname === href || pathname.startsWith(`${href}/`) || (href === "/recipes" && pathname === "/");
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-[0.6875rem] ${
                  current ? "font-semibold text-accent" : "font-medium text-ink-muted"
                }`}
              >
                {/* A filled icon as well as colour, so the current tab never relies on colour alone. */}
                <Icon size={26} weight={current ? "fill" : "regular"} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
