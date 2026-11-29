import type { Metadata } from "next";
import PowerPage from "@/components/sim/PowerPage";

export const metadata: Metadata = {
  title: "Power & energy — Broodshift",
};

export default function Page() {
  return <PowerPage />;
}
