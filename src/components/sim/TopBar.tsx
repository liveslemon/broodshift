"use client";

import { ChevronDown, Download, Pause, Play } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { fmtClock } from "@/lib/sim/engine";
import { downloadText, framesToCsv } from "@/lib/sim/export";
import { FARM } from "@/lib/sim/farm";
import { getActiveIssues } from "@/lib/sim/issues";
import { SCENARIO_LIST } from "@/lib/sim/scenarios";
import { useSim } from "@/lib/sim/SimContext";
import type { Mode, ScenarioId } from "@/lib/sim/types";

const STATUS_DOT: Record<string, string> = {
  ok: "bg-leaf",
  warn: "bg-yolk",
  danger: "bg-danger",
};

function statusOf(frame: { blackout: boolean; genOn: boolean; gridUp: boolean }) {
  if (frame.blackout) return { dot: "danger", text: "Blackout" };
  if (frame.genOn) return { dot: "warn", text: "On generator" };
  if (!frame.gridUp) return { dot: "warn", text: "Grid down · battery" };
  return { dot: "ok", text: "Grid + solar" };
}

export default function TopBar() {
  const { scenarioId, setScenarioId, mode, setMode, frame, frames, paused, togglePaused, role, setRole } = useSim();
  const status = statusOf(frame);
  const alerts = getActiveIssues(frame).length;
  const scenarioName = SCENARIO_LIST.find((sc) => sc.id === scenarioId)?.name ?? scenarioId;

  const exportCsv = () => downloadText(`broodshift-${scenarioId}-${mode}.csv`, framesToCsv(frames));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-panel">
      <div className="mx-auto grid max-w-[1440px] grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-2 px-3 py-2 text-[12.5px] sm:px-4 lg:grid-cols-[minmax(0,1fr)_auto]">
        <Link href="/" aria-label="Broodshift home" className="shrink-0 lg:hidden">
          <Logo />
        </Link>

        <div className="min-w-0 lg:col-start-1">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-medium text-fg">{FARM.name}</span>
            <span
              className="shrink-0 rounded-full border border-line px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-dim sm:text-[10px]"
              title="Every reading comes from a deterministic simulation. No live farm sensors or hardware are connected; the server API only runs model counterfactuals."
            >
              Simulated
            </span>
          </div>
          <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] text-muted" aria-label="Simulation status">
            <span className={`size-1.5 shrink-0 rounded-full ${STATUS_DOT[status.dot]}`} aria-hidden="true" />
            <span className="truncate">{status.text}</span>
            <span className="text-dim" aria-hidden="true">·</span>
            <time className="shrink-0 font-mono text-fg" dateTime={fmtClock(frame.t)}>
              {fmtClock(frame.t)}
            </time>
            {paused && <span className="shrink-0 font-medium text-heat">Paused</span>}
          </div>
        </div>

        <div className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1">
          <ButtonGroup className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto_auto] lg:flex lg:w-auto">
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Weather scenario"
                render={
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-w-0 justify-between gap-1.5 text-[11px] sm:text-[12px] lg:max-w-[220px]"
                  />
                }
              >
                <span className="truncate">{scenarioName}</span>
                <ChevronDown className="size-3.5 shrink-0 text-muted" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuRadioGroup value={scenarioId} onValueChange={(v) => setScenarioId(v as ScenarioId)}>
                  {SCENARIO_LIST.map((sc) => (
                    <DropdownMenuRadioItem key={sc.id} value={sc.id}>
                      {sc.name}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Controller shown in live readings"
                render={<Button variant="outline" size="sm" className="min-w-0 justify-between gap-1.5 text-[11px] sm:text-[12px]" />}
              >
                <span className="truncate">{mode === "broodshift" ? "Broodshift" : "Typical farm"}</span>
                <ChevronDown className="size-3.5 shrink-0 text-muted" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuRadioGroup value={mode} onValueChange={(v) => setMode(v as Mode)}>
                  <DropdownMenuRadioItem value="broodshift">Broodshift</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="typical">Typical farm</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Dashboard view"
                render={<Button variant="outline" size="sm" className="min-w-0 justify-between gap-1.5 text-[11px] sm:text-[12px]" />}
              >
                <span className="truncate capitalize">{role}</span>
                <ChevronDown className="size-3.5 shrink-0 text-muted" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuRadioGroup value={role} onValueChange={(v) => setRole(v as typeof role)}>
                  <DropdownMenuRadioItem value="owner">Owner</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="technician">Technician</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="outline"
              size="icon-sm"
              onClick={togglePaused}
              aria-label={paused ? "Resume simulation" : "Pause simulation"}
              title={paused ? "Resume simulation" : "Pause simulation"}
            >
              {paused ? <Play /> : <Pause />}
            </Button>

            <Button
              variant="outline"
              size="icon-sm"
              onClick={exportCsv}
              aria-label="Export today's data as CSV"
              title="Export today's data as CSV"
            >
              <Download />
            </Button>
          </ButtonGroup>
        </div>

        {alerts > 0 && (
          <Button
            variant="destructive"
            size="sm"
            nativeButton={false}
            className="col-span-2 h-7 justify-self-start rounded-full px-2 font-mono text-[11px] lg:col-span-1 lg:col-start-1 lg:row-start-2"
            render={<Link href="/dashboard#needs-attention" />}
          >
            {alerts} active alerts · needs attention
          </Button>
        )}
      </div>
    </header>
  );
}
