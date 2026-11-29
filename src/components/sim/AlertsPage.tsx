"use client";

import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { fmtClock } from "@/lib/sim/engine";
import { useSim } from "@/lib/sim/SimContext";
import type { AlertLevel } from "@/lib/sim/types";

const LEVELS: { key: AlertLevel; label: string; cls: string }[] = [
  { key: "danger", label: "Danger", cls: "bg-danger/15 text-danger" },
  { key: "warn", label: "Heads-up", cls: "bg-heat/15 text-heat" },
  { key: "action", label: "Action", cls: "bg-yolk/25 text-fg" },
  { key: "good", label: "Good", cls: "bg-leaf/15 text-leaf" },
  { key: "info", label: "Info", cls: "bg-sage/20 text-olive" },
];

export default function AlertsPage() {
  const { runs, mode, frame } = useSim();
  const [levels, setLevels] = useState<Set<AlertLevel>>(new Set());
  const [query, setQuery] = useState("");
  const [showFuture, setShowFuture] = useState(false);

  const events = runs[mode].events;
  const availableEvents = useMemo(
    () => events.filter((event) => showFuture || event.t <= frame.t + 1e-6),
    [events, showFuture, frame.t],
  );
  const levelCounts = useMemo(
    () => availableEvents.reduce((counts, event) => {
      counts[event.level] += 1;
      return counts;
    }, { danger: 0, warn: 0, action: 0, good: 0, info: 0 }),
    [availableEvents],
  );
  const filtered = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return availableEvents
      .map((event, index) => ({ event, index }))
      .filter(({ event }) => levels.size === 0 || levels.has(event.level))
      .filter(({ event }) => !search
        || event.title.toLocaleLowerCase().includes(search)
        || (event.body ?? "").toLocaleLowerCase().includes(search))
      .sort((a, b) => b.event.t - a.event.t || b.index - a.index);
  }, [availableEvents, levels, query]);

  const toggle = (k: AlertLevel) =>
    setLevels((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  const hasFilters = levels.size > 0 || query.length > 0 || showFuture;
  const clearFilters = () => {
    setLevels(new Set());
    setQuery("");
    setShowFuture(false);
  };

  return (
    <div className="space-y-3">
      <Card size="sm">
        <CardContent>
          <div className="flex flex-col gap-3">
            <Input
              aria-label="Search alerts"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search alerts…"
              className="w-full rounded-full"
            />
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter alerts by level">
              {LEVELS.map((l) => (
                <button
                  key={l.key}
                  type="button"
                  aria-pressed={levels.has(l.key)}
                  onClick={() => toggle(l.key)}
                  className={`min-h-9 rounded-full border px-3 py-1 text-[11.5px] font-medium transition ${
                    levels.has(l.key) ? `${l.cls} border-transparent` : "border-line text-muted hover:text-fg"
                  }`}
                >
                  {l.label}<span className="ml-1 opacity-70">{levelCounts[l.key]}</span>
                </button>
              ))}
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-9 rounded-full px-3 py-1 text-[11.5px] font-medium text-muted underline-offset-2 hover:text-fg hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-3">
              <Label className="flex min-h-9 items-center gap-2 text-[11.5px] font-normal text-muted">
                Include the full day
                <Switch checked={showFuture} onCheckedChange={setShowFuture} aria-label="Include future alerts from the full day" />
              </Label>
              <span className="text-[11px] text-dim">
                {showFuture ? "Showing alerts for all 24 hours" : `Showing alerts through ${fmtClock(frame.t)}`}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardContent>
          <div className="mb-2 text-[12px] text-muted">
            {filtered.length} of {availableEvents.length} alert{availableEvents.length === 1 ? "" : "s"} ·{" "}
            {mode === "broodshift" ? "Broodshift" : "typical farm"} controller
          </div>
          <div className="space-y-2">
            {filtered.length === 0 && (
              <p className="py-8 text-center text-[12.5px] text-dim">
                {availableEvents.length === 0
                  ? "No alerts have occurred in this part of the day."
                  : "No alerts match these filters. Try changing the search or clearing the filters."}
              </p>
            )}
            {filtered.map(({ event: e, index }) => {
              const lvl = LEVELS.find((l) => l.key === e.level)!;
              const upcoming = e.t > frame.t + 1e-6;
              return (
                <div key={`${e.t}-${e.level}-${e.title}-${index}`} className="flex min-w-0 flex-col gap-2 rounded-lg border border-line bg-panel-2/40 p-3 sm:flex-row sm:items-start sm:gap-3">
                  <span className={`h-fit shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${lvl.cls}`}>{lvl.label}</span>
                  <div className="min-w-0 flex-1">
                    <div className="break-words text-[13px] font-medium text-fg">{e.title}</div>
                    {e.body && <p className="mt-0.5 break-words text-[12px] text-muted">{e.body}</p>}
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-dim">
                    {upcoming && <span className="mr-1 font-sans">Upcoming ·</span>}
                    {fmtClock(e.t)}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
