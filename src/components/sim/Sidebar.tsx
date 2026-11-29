"use client";

import { PanelLeft, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import {
  Sidebar as SidebarRoot,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { FARM } from "@/lib/sim/farm";
import { NAV } from "./nav";

/** A clearly visible, always-reachable toggle — attached to the sidebar
 * itself rather than buried in the top bar. */
function SidebarToggle({ className = "" }: { className?: string }) {
  const { toggleSidebar } = useSidebar();
  return (
    <Button
      variant="outline"
      size="icon-sm"
      onClick={toggleSidebar}
      aria-label="Toggle dashboard sidebar"
      title="Toggle sidebar"
      className={`shrink-0 border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground ${className}`}
    >
      <PanelLeft />
    </Button>
  );
}

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <SidebarRoot collapsible="icon">
      <SidebarHeader className="gap-2 py-3">
        <div className="flex items-center justify-between gap-1 group-data-[collapsible=icon]:hidden">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 px-1">
            <LogoMark className="size-6 shrink-0" />
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-[13px] font-semibold text-sidebar-foreground">broodshift</span>
              <span className="truncate text-[11px] text-sidebar-foreground/60">{FARM.name}</span>
            </div>
          </Link>
          <SidebarToggle />
        </div>
        <div className="hidden group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
          <SidebarToggle />
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Monitor</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => {
                const active = item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      render={<Link href={item.href} aria-current={active ? "page" : undefined} />}
                      isActive={active}
                      tooltip={item.label}
                    >
                      <Icon className="size-4" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<Link href="/dashboard/settings" aria-current={pathname.startsWith("/dashboard/settings") ? "page" : undefined} />}
              isActive={pathname.startsWith("/dashboard/settings")}
              tooltip="Settings"
            >
              <Settings className="size-4" />
              <span>Settings</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </SidebarRoot>
  );
}
