import type { Metadata } from "next";
import WaterFeedPage from "@/components/sim/WaterFeedPage";

export const metadata: Metadata = {
  title: "Water & feed — Broodshift",
};

export default function Page() {
  return <WaterFeedPage />;
}
