"use client";

import type { ReactNode } from "react";
import { SimProvider } from "@/lib/sim/SimContext";
import MobileNav from "@/components/sim/MobileNav";
import Sidebar from "@/components/sim/Sidebar";
import TopBar from "@/components/sim/TopBar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SimProvider>
      <SidebarProvider className="bg-bg print:bg-white">
        <a
          href="#dashboard-content"
          className="sr-only z-50 rounded-md bg-panel px-3 py-2 text-sm text-fg focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          Skip to dashboard content
        </a>
        <div className="print:hidden">
          <Sidebar />
        </div>
        <SidebarInset className="min-w-0 bg-bg">
          <div className="print:hidden">
            <TopBar />
          </div>
          <main
            id="dashboard-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 space-y-4 scroll-mt-24 px-3 py-4 pb-[calc(5rem+env(safe-area-inset-bottom))] outline-none sm:px-4 print:max-w-none print:p-0 lg:pb-4"
          >
            {children}
          </main>
        </SidebarInset>
        <div className="print:hidden">
          <MobileNav />
        </div>
      </SidebarProvider>
      <Toaster position="bottom-right" />
    </SimProvider>
  );
}
