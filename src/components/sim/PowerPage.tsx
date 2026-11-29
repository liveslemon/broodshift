"use client";

import { Card, CardContent } from "@/components/ui/card";
import { useSim } from "@/lib/sim/SimContext";
import OverrideControl from "./OverrideControl";
import PowerFlowDiagram from "./PowerFlowDiagram";
import PowerPanel from "./PowerPanel";
import TrendChart from "./TrendChart";

export default function PowerPage() {
  const { frame, role, mode, scenarioId, paused } = useSim();
  const simulatedTime = `${String(Math.floor(frame.t) % 24).padStart(2, "0")}:${String(
    Math.floor((frame.t % 1) * 60),
  ).padStart(2, "0")}`;

  return (
    <div className="space-y-3">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-dim">Operations / utilities</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-fg sm:text-2xl">Power &amp; energy</h1>
          <p className="mt-1 max-w-2xl text-[12px] text-muted">
            Live simulated supply, critical loads, battery state and generator controls.
          </p>
        </div>
        <div role="group" className="flex flex-wrap items-center gap-2 text-[11px]" aria-label="Simulation status">
          <span
            role="status"
            aria-live="polite"
            className={`rounded-full border px-2.5 py-1 font-medium ${
              paused ? "border-line bg-panel-2 text-muted" : "border-leaf/25 bg-leaf/5 text-leaf"
            }`}
          >
            {paused ? "Simulation paused" : "Simulation running"}
          </span>
          <span className="rounded-full border border-line bg-panel-2 px-2.5 py-1 text-muted">
            {mode === "broodshift" ? "Broodshift" : "Typical"} · {scenarioId.replaceAll("_", " ")} · {simulatedTime}
          </span>
        </div>
      </header>
      <PowerFlowDiagram f={frame} />
      <OverrideControl />
      <PowerPanel f={frame} />
      {role === "owner" ? (
        <TrendChart />
      ) : (
        <Card>
          <CardContent className="py-4 text-center text-[12px] text-dim">14-day diesel cost trend is in the owner view.</CardContent>
        </Card>
      )}
    </div>
  );
}
