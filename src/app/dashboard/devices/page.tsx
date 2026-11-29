import type { Metadata } from "next";
import DevicesPage from "@/components/sim/DevicesPage";

export const metadata: Metadata = {
  title: "Devices — Broodshift",
};

export default function Page() {
  return <DevicesPage />;
}
