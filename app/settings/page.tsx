import type { Metadata } from "next";
import { SettingsScreen } from "@/components/settings/SettingsScreen";

export const metadata: Metadata = { title: "Settings · Cooly" };

export default function SettingsPage() {
  return (
    <main id="main" className="px-5 pt-8">
      <h1 className="font-serif text-title">Settings</h1>
      <SettingsScreen />
    </main>
  );
}
