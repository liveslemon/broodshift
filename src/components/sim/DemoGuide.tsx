"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSim } from "@/lib/sim/SimContext";

export default function DemoGuide() {
  const { scenarioId, mode, paused, togglePaused, startGuidedDemo } = useSim();
  const isGuidedScenario = scenarioId === "heatwave_fault" && mode === "typical";

  return (
    <Card size="sm" className="border-cool/30 bg-cool/5">
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-cool">Guided walkthrough</div>
          <CardTitle className="text-[13px]">A worst-day, side by side</CardTitle>
        </div>
        {isGuidedScenario ? (
          <div className="flex shrink-0 gap-2">
            <Button size="sm" variant="outline" onClick={startGuidedDemo} aria-label="Restart guided demo">
              <RotateCcw className="size-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </Button>
            <Button size="sm" onClick={togglePaused}>
              {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
              {paused ? "Resume" : "Pause"}
            </Button>
          </div>
        ) : (
          <Button size="sm" className="shrink-0" onClick={startGuidedDemo}>
            <Play className="size-3.5" />
            Start demo
          </Button>
        )}
      </CardHeader>
      <CardContent className="pt-0">
        <p className="max-w-3xl text-[12px] leading-relaxed text-muted">
          {isGuidedScenario
            ? `${paused ? "Paused at 12:45." : "Walkthrough running."} Resume to follow the typical farm through the 13:30 grid cut, a generator failure at peak heat, and the 17:45 recovery. Compare both controllers above as the same weather unfolds.`
            : "Jump to 12:45 on the hardest simulated day. The typical farm is selected so you can follow the grid cut and generator failure; Broodshift stays visible beside it for a like-for-like comparison."}
        </p>
        <p className="mt-1.5 text-[10.5px] text-dim">
          All readings are simulated. Starting the walkthrough changes the scenario and viewing mode, and pauses at the start point.
        </p>
      </CardContent>
    </Card>
  );
}
