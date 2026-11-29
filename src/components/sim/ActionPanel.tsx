"use client";

import { Check, Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FARM } from "@/lib/sim/farm";
import { getActiveIssues, type Issue } from "@/lib/sim/issues";
import { useSim } from "@/lib/sim/SimContext";
import type { AlertLevel, Frame } from "@/lib/sim/types";

const LEVEL_ORDER: Record<AlertLevel, number> = { danger: 0, warn: 1, action: 2, info: 3, good: 4 };
const LEVEL_LABEL: Record<string, string> = { danger: "Urgent", warn: "Heads-up", action: "To do" };
const LEVEL_BADGE: Record<string, string> = {
  danger: "border-transparent bg-danger/15 text-danger",
  warn: "border-transparent bg-heat/15 text-heat",
  action: "border-transparent bg-yolk/25 text-fg",
};

function currentOutcome(issue: Issue, frame: Frame) {
  switch (issue.key) {
    case "blackout":
      return `Cooling delivery ${frame.loads.cooling.toFixed(1)} kW; battery ${Math.round(frame.socPct * 100)}%.`;
    case "genBroken":
      return `Generator unavailable; ${frame.gridUp ? "grid is supplying the house" : `battery at ${Math.round(frame.socPct * 100)}%`}.`;
    case "nh3":
      return `NH₃ ${frame.nh3.toFixed(1)} ppm; fans at ${Math.round(frame.coolingLevel * 100)}%.`;
    case "co2":
      return `CO₂ ${Math.round(frame.co2)} ppm; fans at ${Math.round(frame.coolingLevel * 100)}%.`;
    case "pen": {
      const pen = frame.penWater.findIndex((flow) => flow < Math.max(...frame.penWater) * 0.85);
      return pen < 0
        ? "Pen flow is back within the normal range."
        : `Pen ${pen + 1} flow ${frame.penWater[pen].toFixed(1)} L/h; best pen ${Math.max(...frame.penWater).toFixed(1)} L/h.`;
    }
    case "mortality":
      return `${Math.round(frame.birdsLost)} of ${FARM.birds.toLocaleString()} birds lost in this modelled day.`;
    default:
      return null;
  }
}

/** What needs attention right now, ranked, each with a recommended response
 * and an acknowledge action — the difference between a dashboard that just
 * shows readings and one that tells the farmer what to do about them. */
export default function ActionPanel() {
  const { frame, acknowledged, acknowledge, unacknowledge } = useSim();
  const issues = getActiveIssues(frame).sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
  const open = issues.filter((i) => !acknowledged.has(i.key));
  const closed = issues.filter((i) => acknowledged.has(i.key));

  return (
    <Card id="needs-attention" size="sm">
      <CardHeader>
        <CardTitle className="text-[13px]">Needs attention</CardTitle>
        {open.length > 0 && (
          <CardAction>
            <Badge role="status" aria-live="polite" variant="destructive">{open.length} open</Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="space-y-2">
        {issues.length === 0 && (
          <p role="status" className="rounded-lg bg-leaf/10 px-3 py-2.5 text-[12.5px] text-leaf">
            All clear — no active alerts for this simulation frame.
          </p>
        )}
        {open.map((issue) => {
          const outcome = currentOutcome(issue, frame);
          return (
            <div key={issue.key} className="rounded-lg border border-line bg-panel-2/40 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge className={LEVEL_BADGE[issue.level]}>{LEVEL_LABEL[issue.level]}</Badge>
                  <span className="text-[13px] font-medium text-fg">{issue.title}</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 shrink-0 px-2 text-[11px]"
                  aria-label={`Acknowledge ${issue.title}`}
                  onClick={() => acknowledge(issue.key)}
                >
                  <Check className="size-3" /> Acknowledge
                </Button>
              </div>
              <p className="mt-1.5 text-[12px] text-muted">{issue.detail}</p>
              {outcome && (
                <p className="mt-1 text-[12px] text-muted">
                  <span className="font-medium text-fg">Current simulated outcome: </span>
                  {outcome}
                </p>
              )}
              <p className="mt-1 text-[12px] text-fg">
                <span className="font-medium text-dim">Recommended: </span>
                {issue.recommended}
              </p>
            </div>
          );
        })}

        {closed.length > 0 && (
          <div className="pt-1">
            <div className="mb-1.5 text-[10.5px] uppercase tracking-wider text-dim">
              Acknowledged, still active · {closed.length}
            </div>
            {closed.map((issue) => (
              <div key={issue.key} className="flex items-center justify-between gap-2 py-1 text-[12px] text-dim">
                <span className="truncate">{issue.title}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 shrink-0 px-2 text-[11px]"
                  aria-label={`Reopen ${issue.title}`}
                  onClick={() => unacknowledge(issue.key)}
                >
                  <Undo2 className="size-3" /> Unacknowledge
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
