import type { Metadata } from "next";
import OverviewPage from "@/components/sim/OverviewPage";

export const metadata: Metadata = {
  title: "Farm overview | Broodshift",
};

export default function DashboardPage() {
  return <OverviewPage />;
}
