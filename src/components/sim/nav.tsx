import { AlertTriangle, Droplets, LayoutGrid, Router, Zap } from "lucide-react";
import type { ComponentType } from "react";

export interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: ComponentType<{ className?: string }>;
}

export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", short: "Overview", icon: LayoutGrid },
  { href: "/dashboard/power", label: "Power & energy", short: "Power", icon: Zap },
  { href: "/dashboard/water-feed", label: "Water & feed", short: "Water", icon: Droplets },
  { href: "/dashboard/devices", label: "Devices", short: "Devices", icon: Router },
  { href: "/dashboard/alerts", label: "Alerts", short: "Alerts", icon: AlertTriangle },
];
