import type { Metadata } from "next";
import AlertsPage from "@/components/sim/AlertsPage";

export const metadata: Metadata = {
  title: "Alerts — Broodshift",
};

export default function Page() {
  return <AlertsPage />;
}
