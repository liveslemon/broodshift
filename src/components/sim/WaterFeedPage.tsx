"use client";

import { AlertTriangle, CheckCircle2, Droplets, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FARM, feedRateKgH, feedSchedule } from "@/lib/sim/farm";
import { SCENARIOS } from "@/lib/sim/scenarios";
import { useSim } from "@/lib/sim/SimContext";
import StatTile from "./StatTile";

const W = 1000;
const H = 56;
const PAD = { l: 44, r: 10 };
const x = (t: number) => PAD.l + (t / 24) * (W - PAD.l - PAD.r);

interface WaterRequest {
  id: string;
  location: string;
  note: string;
  createdAt: string;
}

function FeedTimeline() {
  const { frame, mode, scenarioId } = useSim();
  const hotDay = SCENARIOS[scenarioId].forecast.peakTemp >= 36;
  const schedule = feedSchedule(mode === "broodshift", hotDay);
  const rate = feedRateKgH(schedule);
  const timeMarkerX = x(Math.max(0, Math.min(24, frame.t)));

  return (
    <div>
      {schedule.length > 0 ? (
        <>
          <svg
            viewBox={`0 0 ${W} ${H + 18}`}
            className="block h-auto w-full select-none"
            role="img"
            aria-labelledby="feed-timeline-title feed-timeline-description"
          >
            <title id="feed-timeline-title">Today&apos;s feed windows</title>
            <desc id="feed-timeline-description">
              {schedule.length} scheduled feed windows, with a marker showing the current simulated time.
            </desc>
            <rect x={PAD.l} y={10} width={W - PAD.l - PAD.r} height={18} rx="9" fill="var(--color-panel-2)" />
            {schedule.map((window) => (
              <rect
                key={`${window.start}-${window.end}`}
                x={x(window.start)}
                y={10}
                width={Math.max(1, x(window.end) - x(window.start))}
                height={18}
                rx="4"
                fill="#d9a441"
              />
            ))}
            <line x1={timeMarkerX} x2={timeMarkerX} y1={4} y2={34} stroke="#14251e" strokeOpacity="0.7" strokeWidth="2" />
            {[0, 6, 12, 18, 24].map((hour) => (
              <text key={hour} x={x(hour)} y={46} textAnchor="middle" fontSize="10" fill="#2b3027" fontFamily="var(--font-mono)">
                {String(hour % 24).padStart(2, "0")}:00
              </text>
            ))}
          </svg>
          <p className="mt-1 text-[11px] text-muted">
            {schedule.length} feed windows · {rate.toFixed(0)} kg/h while feeding · current marker:{" "}
            {String(Math.floor(frame.t) % 24).padStart(2, "0")}:{String(Math.floor((frame.t % 1) * 60)).padStart(2, "0")}
          </p>
        </>
      ) : (
        <p className="rounded-lg border border-dashed border-line px-3 py-4 text-[12px] text-muted">
          No feed windows are scheduled for this scenario.
        </p>
      )}
    </div>
  );
}

export default function WaterFeedPage() {
  const { frame: f, mode, scenarioId, paused } = useSim();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [location, setLocation] = useState("Pen 1 drinker line");
  const [note, setNote] = useState("");
  const [requests, setRequests] = useState<WaterRequest[]>([]);
  const maxFlow = f.penWater.length ? Math.max(...f.penWater) : 0;
  const faultyIdx = f.penWater.findIndex((value) => maxFlow > 0 && value < maxFlow * 0.85);
  const lowTank = f.tankPct < 0.2;

  const submitRequest = () => {
    const request: WaterRequest = {
      id: `${Date.now()}-${requests.length}`,
      location,
      note: note.trim(),
      createdAt: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    };
    setRequests((current) => [request, ...current]);
    setNote("");
    setDialogOpen(false);
    toast.success("Water issue noted", {
      description: "Saved on this page only; no service team was contacted.",
    });
  };

  return (
    <div className="space-y-3">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-dim">Operations / daily supply</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-fg sm:text-2xl">Water &amp; feed</h1>
          <p className="mt-1 max-w-2xl text-[12px] text-muted">
            Tank reserve, pen-level drinker flow, feed timing and heat-day dosing.
          </p>
        </div>
        <div role="group" className="flex flex-wrap items-center gap-2 text-[11px]" aria-label="Simulation status">
          <Badge role="status" aria-live="polite" variant={paused ? "secondary" : "outline"}>
            {paused ? "Simulation paused" : "Simulation running"}
          </Badge>
          <span className="rounded-full border border-line bg-panel-2 px-2.5 py-1 text-muted">
            {mode === "broodshift" ? "Broodshift" : "Typical"} · {scenarioId.replaceAll("_", " ")}
          </span>
        </div>
      </header>

      <section aria-label="Water supply overview" className="grid gap-3 lg:grid-cols-[180px_1fr]">
        <StatTile
          label="Overhead tank"
          value={`${Math.round(f.tankPct * 100)}%`}
          sub={`${Math.round(f.tankPct * FARM.tankCapL).toLocaleString()} / ${FARM.tankCapL.toLocaleString()} L`}
          color={lowTank ? "#b3402a" : undefined}
          frac={f.tankPct}
          detail={lowTank ? "Reserve is below 20%. Check replenishment and pump operation." : "Tank reserve is above the low-level threshold."}
        />
        <Card size="sm">
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[13px]">Pen water flow</CardTitle>
              <p className="mt-1 text-[11px] text-muted">Current simulated flow rate by pen.</p>
            </div>
            {faultyIdx >= 0 ? (
              <Badge variant="destructive"><AlertTriangle aria-hidden="true" className="size-3" /> Pen {faultyIdx + 1} low</Badge>
            ) : f.penWater.length > 0 ? (
              <Badge variant="secondary"><CheckCircle2 aria-hidden="true" className="size-3" /> Flow balanced</Badge>
            ) : (
              <Badge variant="outline">No readings</Badge>
            )}
          </CardHeader>
          <CardContent>
            {f.penWater.length > 0 ? (
              <>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {f.penWater.map((value, i) => (
                    <div key={i} role="group" aria-label={`Pen ${i + 1} water meter`}>
                      <StatTile
                        label={`Pen ${i + 1}`}
                        value={`${value.toFixed(1)} L/h`}
                        flag={i === faultyIdx}
                        detail={
                          i === faultyIdx
                            ? "Flow is currently below 85% of the highest-reading pen. Inspect the drinker line."
                            : "Current simulated drinker-line flow for this pen."
                        }
                      />
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-muted">
                  A low relative reading can indicate a blocked drinker line. This page shows the current comparison;
                  the controller&apos;s alert rule uses its own duration threshold.
                </p>
              </>
            ) : (
              <p role="status" className="rounded-lg border border-dashed border-line px-3 py-4 text-[12px] text-muted">
                Pen flow readings are unavailable for this frame.
              </p>
            )}
          </CardContent>
        </Card>
      </section>

      {(lowTank || faultyIdx >= 0) && (
        <Card className="border-heat/30 bg-heat/5" role="status" aria-live="polite">
          <CardContent className="flex items-start gap-2 py-3 text-[12px] text-fg">
            <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-heat" />
            <p>
              {lowTank && faultyIdx >= 0
                ? `Tank reserve is low and Pen ${faultyIdx + 1} flow is below the current comparison range.`
                : lowTank
                  ? "Tank reserve is below 20%; verify the water source and pump."
                  : `Pen ${faultyIdx + 1} flow is below the current comparison range; inspect the line.`}
            </p>
          </CardContent>
        </Card>
      )}

      <Card size="sm">
        <CardHeader>
          <CardTitle className="text-[13px]">Feed schedule</CardTitle>
        </CardHeader>
        <CardContent>
          <FeedTimeline />
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader className="flex-row items-center gap-2">
          <Droplets aria-hidden="true" className="size-4 text-cool" />
          <CardTitle className="text-[13px]">Heat dosing</CardTitle>
          <Badge className="ml-auto" variant={f.dosing ? "outline" : "secondary"}>
            {f.dosing ? "Active" : "Standby"}
          </Badge>
        </CardHeader>
        <CardContent>
          <p className="text-[12.5px] text-fg">
            {f.dosing ? "Electrolytes + vitamin C are in the water now." : "No heat-dosing cycle is active."}{" "}
            <span className="text-muted">
              Dosing is triggered when tomorrow&apos;s forecast peak is ≥ {FARM.dosingPeakTempThreshold}°C.
            </span>
          </p>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div>
            <CardTitle className="text-[13px]">Water issue notes</CardTitle>
            <p className="mt-1 text-[11px] text-muted">Record a suspected leak, blocked line or pump problem.</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button size="sm" variant="outline" />}>
              <Send aria-hidden="true" className="size-3.5" /> Flag an issue
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Flag a water issue</DialogTitle>
                <DialogDescription>
                  This creates a note on this page only. It does not notify a technician or change the simulation.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="water-issue-location">Area</Label>
                  <select
                    id="water-issue-location"
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    className="h-9 w-full rounded-md border border-line bg-bg px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {["Pen 1 drinker line", "Pen 2 drinker line", "Pen 3 drinker line", "Pen 4 drinker line", "Overhead tank", "Water pump", "Other"].map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="water-issue-note">Notes (optional)</Label>
                  <Textarea
                    id="water-issue-note"
                    value={note}
                    maxLength={300}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Describe what you observed…"
                  />
                  <p className="text-right text-[10px] text-dim">{note.length}/300</p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button onClick={submitRequest}>Save note</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent aria-live="polite">
          {requests.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line px-3 py-4 text-[12px] text-muted">
              No water issue notes yet. Use “Flag an issue” to record an observation.
            </p>
          ) : (
            <ul className="space-y-2">
              {requests.map((request) => (
                <li key={request.id} className="flex flex-col gap-1 rounded-lg border border-line bg-panel-2/40 p-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-[12px] font-medium text-fg">{request.location}</p>
                    {request.note && <p className="mt-1 whitespace-pre-wrap text-[11px] text-muted">{request.note}</p>}
                    <p className="mt-1 text-[10px] text-dim">Local note · {request.createdAt}</p>
                  </div>
                  <Badge variant="outline" className="w-fit shrink-0">Saved locally</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <p className="pb-2 text-center text-[10.5px] text-dim">
        Notes stay in page memory until you leave or reload; this prototype does not send service requests.
      </p>
    </div>
  );
}
