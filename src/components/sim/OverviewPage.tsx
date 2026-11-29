"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { naira, tempText } from "@/lib/format";
import { fmtClock, runDay } from "@/lib/sim/engine";
import { FARM } from "@/lib/sim/farm";
import { GENERATOR_SERVICE_INTERVAL_HOURS, hoursUntilService } from "@/lib/sim/maintenance";
import { monthlyProjection } from "@/lib/sim/results";
import { SCENARIOS, withoutDrinkerFault } from "@/lib/sim/scenarios";
import { useSim, type Role } from "@/lib/sim/SimContext";
import type { Frame, Mode } from "@/lib/sim/types";
import ActionPanel from "./ActionPanel";
import DayChart from "./DayChart";
import DemoGuide from "./DemoGuide";
import EventFeed from "./EventFeed";
import KpiStrip from "./KpiStrip";
import ResilienceLab from "./ResilienceLab";
import ShadowModeBanner from "./ShadowModeBanner";
import StatTile from "./StatTile";
import WeatherStrip from "./WeatherStrip";

function battColor(pct: number) {
  if (pct < 0.2) return "#b3402a"; // critical — red
  return undefined; // default dark text otherwise
}

export default function OverviewPage() {
  const { frame: f, broodshiftFrame, typicalFrame, assumptions, role, runs, mode, scenarioId, idx, frames } = useSim();
  const activeRun = runs[mode];
  const scenario = SCENARIOS[scenarioId];

  // A blocked drinker line is a once-off fault scenario, not a daily
  // occurrence — strip it before projecting across a month, same as
  // scripts/report.ts does, so the two don't quietly disagree.
  const month = useMemo(() => {
    const heatSc = withoutDrinkerFault(SCENARIOS.heatwave);
    const ordinarySc = withoutDrinkerFault(SCENARIOS.ordinary);
    const heat = {
      typical: runDay("typical", heatSc, assumptions).summary,
      broodshift: runDay("broodshift", heatSc, assumptions).summary,
    };
    const ordinary = {
      typical: runDay("typical", ordinarySc, assumptions).summary,
      broodshift: runDay("broodshift", ordinarySc, assumptions).summary,
    };
    const base = monthlyProjection(heat, ordinary, 8);
    const mixSensitivity = [4, 12].map((heatDays) => monthlyProjection(heat, ordinary, heatDays).totalSaved);
    return {
      ...base,
      sensitivityLow: Math.min(base.totalSaved, ...mixSensitivity),
      sensitivityHigh: Math.max(base.totalSaved, ...mixSensitivity),
    };
  }, [assumptions]);

  const serviceLeft = hoursUntilService(broodshiftFrame.genHours);
  const totalWater = f.penWater.reduce((x, y) => x + y, 0);
  const faultyPen = Math.min(...f.penWater) < Math.max(...f.penWater) * 0.85;

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">Farm overview</h1>
        <p className="mt-0.5 text-[12px] text-muted">Current conditions, controller performance, and actions for today.</p>
      </div>
      <ShadowModeBanner />
      <DemoGuide />
      <ActionPanel />

      <section className="space-y-1.5">
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1 px-1">
          <div>
            <h2 className="text-[13px] font-semibold text-fg">Live house readings</h2>
            <p className="text-[10.5px] text-dim">
              {mode === "broodshift" ? "Broodshift" : "Typical farm"} · simulation time {fmtClock(f.t)}
            </p>
          </div>
          <span className="text-[10px] text-dim">Modelled values · not connected sensors</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatTile
            label="Inside temp"
            value={`${f.tIn.toFixed(1)}°C`}
            sub={`outside ${f.tOut.toFixed(1)}°C`}
            color={tempText(f.tIn)}
            frac={(f.tIn - 20) / 22}
          />
          <StatTile
            label="Humidity"
            value={`${Math.round(f.rhIn * 100)}%`}
            sub={`outside ${Math.round(f.rhOut * 100)}%`}
            frac={f.rhIn}
          />
          <StatTile
            label="Battery"
            value={`${Math.round(f.socPct * 100)}%`}
            sub={`${Math.round(f.socPct * FARM.batteryKWh)}/${FARM.batteryKWh} kWh`}
            color={battColor(f.socPct)}
            frac={f.socPct}
          />
          <StatTile
            label="Water tank"
            value={`${Math.round(f.tankPct * 100)}%`}
            sub={`${totalWater.toFixed(0)} L/h draw`}
            flag={faultyPen}
            frac={f.tankPct}
            detail={
              faultyPen
                ? "A pen is drinking under 80% of the others' average — flagged as a likely blocked drinker line or an early sign of disease. See Water & feed for the per-pen breakdown."
                : "Overhead tank level, refilled from the borehole pump. Broodshift tops it up while power is cheap, ahead of a forecast outage."
            }
          />
          <StatTile
            label="Ammonia"
            value={`${f.nh3.toFixed(1)} ppm`}
            sub={`limit ${FARM.nh3LimitPpm}`}
            flag={f.nh3 > FARM.nh3LimitPpm}
            frac={f.nh3 / FARM.nh3LimitPpm}
            detail="Simulated from heat and litter wetness, not a measured sensor in this prototype. Broodshift's ventilation floor rises on its own above 12 ppm, independent of temperature."
          />
          <StatTile
            label="CO₂"
            value={`${Math.round(f.co2)} ppm`}
            sub={`limit ${FARM.co2LimitPpm}`}
            flag={f.co2 > FARM.co2LimitPpm}
            frac={f.co2 / FARM.co2LimitPpm}
            detail="Builds up fastest when curtains are down and airflow is low — exactly when the typical farm's habits (not Broodshift's) let it climb unchecked."
          />
          <StatTile
            label="Diesel today"
            value={`${f.dieselL.toFixed(1)} L`}
            sub={role === "owner" ? naira(f.dieselNaira) : "owner view only"}
            color={f.dieselL > 0.1 ? "#7b4e38" : undefined}
            detail="Litres burned today, from the HOMER generator fuel curve. Broodshift starts the generator on purpose, near full load, so every litre also recharges the battery — see Power & energy."
          />
          <StatTile
            label="Mortality"
            value={`${Math.round(f.birdsLost)}`}
            sub={`of ${FARM.birds.toLocaleString()} · caretaker-logged`}
            color={f.birdsLost >= 0.5 ? "#b3402a" : undefined}
            flag={f.birdsLost >= 1}
            detail="Heat-related deaths begin above 35°C house air; dehydration deaths if the tank runs dry above 28°C. A modelling assumption, not a field measurement — see docs/HOW-IT-WORKS.md."
          />
        </div>
      </section>

      <section aria-labelledby="performance-heading" className="space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1">
          <h2 id="performance-heading" className="text-[13px] font-semibold text-fg">
            Performance so far
          </h2>
          <p className="text-[10.5px] text-dim">Cumulative estimates from the start of this simulated day</p>
        </div>
        <KpiStrip broodshift={broodshiftFrame} typical={typicalFrame} assumptions={assumptions} role={role} />
      </section>

      <Tabs defaultValue="comparison">
        <TabsList>
          <TabsTrigger value="comparison">Comparison</TabsTrigger>
          <TabsTrigger value="resilience">Resilience</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="outlook">{role === "owner" ? "Business" : "Equipment"}</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="comparison" className="pt-3">
          <ControllerComparison broodshift={broodshiftFrame} typical={typicalFrame} selected={mode} role={role} />
        </TabsContent>

        <TabsContent value="resilience" className="pt-3">
          <ResilienceLab />
        </TabsContent>

        <TabsContent value="trends" className="space-y-3 pt-3">
          <WeatherStrip />
          <Card size="sm">
            <CardContent>
              <div className="mb-2 text-[11px] text-muted">
                <span className="font-medium text-fg">Today so far</span>
                <span className="ml-2 text-dim">{scenario.description}</span>
              </div>
              <DayChart frames={frames} idx={idx} forecast={{ peakTemp: scenario.forecast.peakTemp, peakHour: scenario.forecast.peakHour }} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="outlook" className="pt-3">
          {role === "owner" ? (
            <Card size="sm">
              <CardHeader>
                <CardTitle className="text-[12.5px]">Illustrative monthly estimate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2 text-[12px]">
                  <Stat label="Base estimate · 8 hot days" value={naira(month.totalSaved, { compact: true })} />
                  <Stat label="Broodshift fee" value={naira(month.broodshiftFee, { compact: true })} />
                  <Stat label="Farmer keeps" value={naira(month.farmerKeeps, { compact: true })} />
                  <Stat label="Diesel saved" value={`${month.dieselLSaved.toFixed(0)} L`} />
                </div>
                <p className="mt-2 text-[10.5px] text-dim">
                  Modelled savings vary from {naira(month.sensitivityLow, { compact: true })} to{" "}
                  {naira(month.sensitivityHigh, { compact: true })} when assuming 4–12 heatwave days (the base mix is{" "}
                  {month.heatDays} heatwave + {month.ordDays} ordinary days). This is scenario sensitivity, not a statistical
                  confidence interval or a field forecast; blocked-drinker faults are excluded.
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card size="sm">
              <CardHeader>
                <CardTitle className="text-[12.5px]">Equipment due</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-fg">Generator service</span>
                  <span className="font-mono text-[13px] font-semibold" style={{ color: serviceLeft < 30 ? "#b3402a" : "var(--color-fg)" }}>
                    {serviceLeft.toFixed(0)} h left
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-dim">Serviced every {GENERATOR_SERVICE_INTERVAL_HOURS} engine-hours.</p>
                <a href="/dashboard/devices" className="mt-1.5 inline-block text-[11px] text-cool underline underline-offset-2">
                  Devices →
                </a>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="activity" className="pt-3">
          <div className="h-[380px]">
            <EventFeed events={activeRun.events} now={f.t} />
          </div>
        </TabsContent>
      </Tabs>

      <p className="pb-6 text-center text-[11px] text-dim">
        One 10,000-layer house, 15 kWp solar, 40 kWh battery and a 30 kVA generator. Figures are modelling assumptions, not
        field measurements.
      </p>
    </div>
  );
}

function ControllerComparison({
  broodshift,
  typical,
  selected,
  role,
}: {
  broodshift: Frame;
  typical: Frame;
  selected: Mode;
  role: Role;
}) {
  return (
    <Card size="sm">
      <CardHeader className="gap-1">
        <CardTitle className="text-[13px]">Controller comparison</CardTitle>
        <p className="text-[10.5px] text-dim">
          Same weather and simulation time ({fmtClock(broodshift.t)}). The selected controller supplies the house readings below.
        </p>
        {role === "owner" && (
          <CardAction>
            <Button size="sm" variant="outline" nativeButton={false} render={<Link href="/dashboard/report" />}>
              Printable day report
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <div className="grid gap-2 sm:grid-cols-2">
          <ControllerCard frame={broodshift} label="Broodshift" selected={selected === "broodshift"} />
          <ControllerCard frame={typical} label="Typical farm" selected={selected === "typical"} />
        </div>
      </CardContent>
    </Card>
  );
}

function ControllerCard({ frame, label, selected }: { frame: Frame; label: string; selected: boolean }) {
  const supply = frame.blackout
    ? "Blackout"
    : frame.genOn
      ? "Generator running"
      : frame.gridUp
        ? "Grid + solar"
        : "Grid down · battery";

  return (
    <section
      aria-label={`${label} controller${selected ? ", selected" : ""}`}
      className={`min-w-0 rounded-lg border p-3 ${selected ? "border-cool/60 bg-cool/5" : "border-line bg-panel-2/30"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h3 className="text-[12px] font-semibold text-fg">{label}</h3>
        {selected ? (
          <span className="rounded-full bg-cool/10 px-2 py-0.5 text-[9px] font-medium text-cool">Selected view</span>
        ) : (
          <span className="text-[9px] text-dim">Comparison</span>
        )}
      </div>
      <p className="mt-1 text-[11px] text-muted">{supply}</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
        <div>
          <dt className="text-[10px] text-dim">Cooling delivered</dt>
          <dd className="font-mono text-[12px] font-medium text-fg">{frame.loads.cooling.toFixed(1)} kW</dd>
        </div>
        <div>
          <dt className="text-[10px] text-dim">Battery</dt>
          <dd className="font-mono text-[12px] font-medium text-fg">{Math.round(frame.socPct * 100)}%</dd>
        </div>
      </dl>
      <p className="mt-2 border-t border-line/60 pt-1.5 text-[10px] text-dim">
        Diesel and mortality totals are in the Performance strip above.
      </p>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11.5px] text-muted">{label}</div>
      <div className="font-mono text-[13px] font-semibold text-fg">{value}</div>
    </div>
  );
}
