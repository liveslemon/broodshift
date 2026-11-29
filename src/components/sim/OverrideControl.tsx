"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSim } from "@/lib/sim/SimContext";

/** A real operator control surface: force the generator on/off. The
 * command is actually applied inside the simulation engine (see
 * decideGenerator in energy.ts) — it holds the generator in that state
 * every step, same as a real BMS override would, rather than just being
 * logged for display. Physical reality still wins: it can't start a
 * broken generator, and it can't do anything useful while the grid is up
 * (the generator just isn't in the circuit then). */
export default function OverrideControl() {
  const { override, setOverride, frame, mode } = useSim();
  const [confirmOff, setConfirmOff] = useState(false);

  const engage = (state: "on" | "off") =>
    setOverride({ active: true, state, by: "You (operator console)", at: Date.now(), sinceT: frame.t });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[13px]">Manual override</CardTitle>
        {override?.active && (
          <CardAction>
            <Badge className="border-transparent bg-heat/15 text-heat">Override active</Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
      <p className="mb-3 text-[12px] text-muted">
        Automatic control runs unless an operator overrides it. Commands apply to the{" "}
        <span className="font-medium text-fg">{mode === "broodshift" ? "Broodshift" : "Typical"} controller</span> currently
        selected; switching controller views changes which run receives an active override. Clear the override to resume
        automatic control.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => engage("on")}
          disabled={!!override?.active && override.state === "on"}
        >
          Force generator ON
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setConfirmOff(true)}
          disabled={!!override?.active && override.state === "off"}
        >
          Force generator OFF
        </Button>
        {override?.active && (
          <Button size="sm" onClick={() => setOverride(null)}>
            Clear override — resume automatic
          </Button>
        )}
      </div>
      {override?.active && (
        <div className="mt-3 rounded-lg border border-heat/30 bg-heat/5 p-2.5 text-[12px] text-fg">
          <span className="font-semibold">Manual override:</span> generator commanded <span className="font-mono">{override.state.toUpperCase()}</span> by{" "}
          {override.by} at {new Date(override.at).toLocaleTimeString("en-GB")}.{" "}
          {override.state === "on" &&
            !frame.genOn &&
            (frame.genBroken
              ? "It's broken right now, so the override can't start it until it's repaired."
              : frame.gridUp
                ? "Grid power is up, so the generator isn't needed — it will start the moment the grid drops, for as long as this override stays on."
                : "Taking effect now.")}
          {override.state === "off" && "Held off, overriding whatever the automatic controller would otherwise decide."}
        </div>
      )}
      <Dialog open={confirmOff} onOpenChange={setConfirmOff}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Force the generator off?</DialogTitle>
            <DialogDescription>
              This overrides automatic generator control for the selected controller. Clear the override to resume
              automatic operation.
            </DialogDescription>
          </DialogHeader>
          {frame.genOn && !frame.gridUp && (
            <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 p-3 text-[12px] text-danger">
              The generator is currently supplying power while the grid is unavailable. Forcing it off may interrupt
              house loads and cooling.
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOff(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => {
                engage("off");
                setConfirmOff(false);
              }}
            >
              Confirm force off
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </CardContent>
    </Card>
  );
}
