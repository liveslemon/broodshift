"use client";

import { Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "./nav";

/** Bottom tab bar for phones/tablets — the sidebar is desktop-only, so this
 * is the mobile equivalent, not an afterthought scroll row. */
export default function MobileNav() {
  const pathname = usePathname();
  const items = [...NAV, { href: "/dashboard/settings", label: "Settings", short: "Settings", icon: Settings }];

  return (
    <nav
      aria-label="Dashboard"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {items.map((item) => {
        const active = item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            title={item.label}
            className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 py-2 text-[9px] leading-tight transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-cool sm:text-[10px] ${active ? "font-medium text-fg" : "text-dim"}`}
          >
            <Icon className="size-[19px] shrink-0" aria-hidden="true" />
            <span className="max-w-full truncate">{item.short}</span>
          </Link>
        );
      })}
    </nav>
  );
}
