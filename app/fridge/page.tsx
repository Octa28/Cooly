import type { Metadata } from "next";
import { FridgeScreen } from "@/components/fridge/FridgeScreen";

export const metadata: Metadata = { title: "My fridge · Cooly" };

export default function FridgePage() {
  return (
    <main id="main" className="px-5 pt-8">
      <h1 className="text-title font-bold">My fridge</h1>
      <FridgeScreen />
    </main>
  );
}
