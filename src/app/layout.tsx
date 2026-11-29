import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Broodshift: the energy-aware climate autopilot for poultry farms",
  description:
    "Broodshift stores cool when power is cheap, rides out grid collapses on battery and thermal mass, and only burns diesel when your birds truly need it.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full font-sans">
      <body className="min-h-full bg-bg text-fg">{children}</body>
    </html>
  );
}
