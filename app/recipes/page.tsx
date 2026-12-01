import type { Metadata } from "next";
import { RecipesScreen } from "@/components/recipes/RecipesScreen";

export const metadata: Metadata = { title: "What are we cooking? · Cooly" };

export default function RecipesPage() {
  return (
    <main id="main" className="px-5 pb-8">
      <RecipesScreen />
    </main>
  );
}
