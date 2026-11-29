import type { Metadata } from "next";
import SettingsPage from "@/components/sim/SettingsPage";

export const metadata: Metadata = {
  title: "Settings — Broodshift",
};

export default function Page() {
  return <SettingsPage />;
}
