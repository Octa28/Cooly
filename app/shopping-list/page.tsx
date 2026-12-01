import type { Metadata } from "next";
import { ShoppingListScreen } from "@/components/shopping/ShoppingListScreen";

export const metadata: Metadata = { title: "Shopping list · Cooly" };

export default function ShoppingListPage() {
  return (
    <main id="main" className="px-5 pt-8">
      <h1 className="font-display text-title font-extrabold">Shopping list</h1>
      <ShoppingListScreen />
    </main>
  );
}
