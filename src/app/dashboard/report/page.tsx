import type { Metadata } from "next";
import ReportPage from "@/components/sim/ReportPage";

export const metadata: Metadata = {
  title: "Day report — Broodshift",
};

export default function Page() {
  return <ReportPage />;
}
