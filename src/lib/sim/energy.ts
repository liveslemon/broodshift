// Energy management system.
//
// Owns everything about where the farm's power comes from: the generator
// start/stop decision, the solar/grid/battery/generator dispatch split each
// step, battery state of charge, and diesel/grid bookkeeping. Knows nothing
// about birds or house temperature beyond the few signals (house air temp,
// forecast) the controllers use as inputs.

import { FARM, genFuelLph } from "./farm";
import type { GeneratorOverride, LoadKey, Scenario, SimEvent, State } from "./types";
import { clamp, STEP_H } from "./util";

/** Shed order for Broodshift when power is short: least important first. */
export const SHED_ORDER: LoadKey[] = ["eggRoom", "mill", "misc", "pump", "feeders", "lights", "cooling"];

/**
 * How much the battery should be charged from the grid right now, ahead of
 * a forecast outage. Broodshift-only; the typical farm never does this.
 */
export function gridChargeRequestKW(
  bs: boolean,
  grid: boolean,
  outageSoon: boolean,
  fc: Scenario["forecast"],
  hotDay: boolean,
  soc: number,
): number {
  if (!(bs && grid && outageSoon && fc.outageStart !== null)) return 0;
  const hours = (fc.outageEnd ?? fc.outageStart + 4) - fc.outageStart;
  const daytime = fc.outageStart < 18 && (fc.outageEnd ?? 24) > 11;
  const deficitKW = daytime && hotDay ? 6 : 3;
  const targetKWh = Math.min(
    FARM.batteryKWh,
    FARM.batteryKWh * FARM.batteryMinPct + hours * deficitKW * 1.2,
  );
  if (soc >= targetKWh - 0.5) return 0;
  return Math.min(12, (targetKWh - soc) / STEP_H);
}

export interface GeneratorDecision {
  genStoppedByGrid: boolean;
}

/** Decide whether the generator should be on or off this step, and narrate it. */
export function decideGenerator(
  t: number,
  s: State,
  grid: boolean,
  genBroken: boolean,
  bs: boolean,
  socPct: number,
  events: SimEvent[],
  once: (key: string, ev: Omit<SimEvent, "t">) => void,
  override?: GeneratorOverride | null,
): GeneratorDecision {
  let genStoppedByGrid = false;
  if (grid) {
    if (s.genOn) {
      s.genOn = false;
      genStoppedByGrid = true;
    }
  } else if (!genBroken) {
    if (!s.genOn) {
      if (bs) {
        // Only burn diesel when birds or battery truly need it
        const batteryLow = socPct < 0.22;
        const heatRisk = s.tAir > 31 && socPct < 0.3;
        if (batteryLow || heatRisk) {
          s.genOn = true;
          events.push({
            t,
            level: "action",
            title: "Generator started on purpose",
            body: `Battery ${Math.round(socPct * 100)}%, house ${s.tAir.toFixed(1)} °C. Running it near full load so every litre also recharges the battery.`,
          });
        }
      } else {
        // Inverter auto-start: generator kicks in when battery falls to 50%
        if (socPct <= 0.5 || s.inverterTripped) {
          s.genOn = true;
          const repaired = !!s.flags["genBrokenNote"];
          events.push({
            t,
            level: "info",
            title: repaired
              ? "Mechanic fixes the generator: power back"
              : "Battery at 50%: generator auto-starts",
            body: repaired
              ? "Fans restart. The generator will run until the grid returns."
              : "It will run until the grid returns, whether it is needed or not.",
          });
        }
      }
    } else if (bs && socPct > 0.55) {
      s.genOn = false;
      events.push({
        t,
        level: "good",
        title: "Generator off: battery recharged",
        body: `Battery back to ${Math.round(socPct * 100)}%. Coasting again.`,
      });
    }
  }
  // Operator override: forces the generator's on/off state regardless of
  // what the controller above decided, but only from the moment it was
  // actually issued (sinceT) — never retroactively, even though the whole
  // day is recomputed whenever the override changes. Only fires an event
  // when it actually flips something — grid-up or a dead battery mean it
  // has nothing to do.
  if (override?.active && t >= override.sinceT) {
    if (override.state === "on" && !grid && !genBroken && !s.genOn) {
      s.genOn = true;
      events.push({
        t,
        level: "action",
        title: "Generator forced ON (manual override)",
        body: `${override.by} overrode the controller. Running regardless of what Broodshift would otherwise decide.`,
      });
    } else if (override.state === "off" && s.genOn) {
      s.genOn = false;
      events.push({
        t,
        level: "warn",
        title: "Generator forced OFF (manual override)",
        body: `${override.by} overrode the controller, which would otherwise be running it now.`,
      });
    }
  }
  if (genBroken && s.genOn) {
    s.genOn = false;
  }
  if (genBroken) {
    once("genBrokenNote", {
      level: bs ? "warn" : "danger",
      title: "Generator breaks down",
      body: bs
        ? `Broodshift recalculates: battery ${Math.round(socPct * 100)}% plus solar can carry the fans until the grid returns. Non-essential loads stay off.`
        : `The mechanic is on the way. The farm is now on whatever is left in the battery (${Math.round(socPct * 100)}%).`,
    });
  }
  return { genStoppedByGrid };
}

export interface DispatchResult {
  loads: Record<LoadKey, number>;
  demand: number;
  solarUsed: number;
  solarSurplus: number;
  gridSupply: number;
  genOut: number;
  battOut: number;
  battIn: number;
  blackout: boolean;
  deferred: LoadKey[];
}

/** Match supply (solar/grid/generator/battery) to the loads that want power. */
export function dispatchPower(
  s: State,
  want: Record<LoadKey, number>,
  deferred: LoadKey[],
  solarAvail: number,
  grid: boolean,
  gridChargeKW: number,
  bs: boolean,
): DispatchResult {
  const loads: Record<LoadKey, number> = { ...want };
  let demand = Object.values(loads).reduce((x, y) => x + y, 0);
  let solarUsed = Math.min(solarAvail, demand);
  let rem = demand - solarUsed;
  let solarSurplus = solarAvail - solarUsed;
  let gridSupply = 0;
  let genOut = 0;
  let battOut = 0;
  let battIn = 0;
  let blackout = false;
  const headroom = Math.max(0, (FARM.batteryKWh - s.soc) / STEP_H / FARM.batteryEff);
  const battAvailKW = Math.min(
    FARM.batteryMaxKW,
    Math.max(0, ((s.soc - FARM.batteryKWh * FARM.batteryMinPct) / STEP_H) * FARM.batteryEff),
  );

  if (grid) {
    s.inverterTripped = false;
    gridSupply = rem;
    rem = 0;
    battIn = Math.min(FARM.batteryMaxKW, headroom, solarSurplus + gridChargeKW);
    gridSupply += Math.max(0, battIn - solarSurplus);
  } else if (s.genOn) {
    s.inverterTripped = false;
    const target = bs ? FARM.genRatedKW * 0.85 : rem + Math.min(6, headroom);
    genOut = clamp(Math.max(rem, target), 0, FARM.genRatedKW);
    const genSurplus = genOut - rem;
    rem = 0;
    battIn = Math.min(FARM.batteryMaxKW, headroom, solarSurplus + genSurplus);
    // generator only burns what is actually used
    genOut = Math.min(genOut, demand - solarUsed + Math.max(0, battIn - solarSurplus));
  } else {
    // Island mode: solar + battery only
    if (!bs && s.inverterTripped) {
      // Typical inverter shut down on low battery and needs grid or generator to reset
      blackout = true;
    } else {
      s.inverterTripped = false;
      if (rem > battAvailKW) {
        if (bs) {
          // Shed the least important loads first
          for (const k of SHED_ORDER) {
            if (rem <= battAvailKW) break;
            if (loads[k] <= 0) continue;
            const cut = k === "cooling" ? Math.min(loads[k], rem - battAvailKW) : loads[k];
            loads[k] -= cut;
            rem -= cut;
            demand -= cut;
            if (!deferred.includes(k)) deferred.push(k);
          }
        } else {
          blackout = true;
          s.inverterTripped = true;
        }
      }
      if (!blackout) {
        battOut = Math.min(rem, battAvailKW);
        rem -= battOut;
        battIn = Math.min(FARM.batteryMaxKW, headroom, solarSurplus);
      }
    }
    if (blackout) {
      for (const k of Object.keys(loads) as LoadKey[]) loads[k] = 0;
      demand = 0;
      solarUsed = 0;
      solarSurplus = solarAvail;
      // tripped inverter still trickle-charges from solar
      battIn = Math.min(FARM.batteryMaxKW, headroom, solarSurplus);
      battOut = 0;
    }
  }

  return { loads, demand, solarUsed, solarSurplus, gridSupply, genOut, battOut, battIn, blackout, deferred };
}

/** Apply this step's charge/discharge to the battery's state of charge. */
export function updateBatterySoc(s: State, battIn: number, battOut: number) {
  s.soc = clamp(
    s.soc + (battIn * FARM.batteryEff - battOut / FARM.batteryEff) * STEP_H,
    0,
    FARM.batteryKWh,
  );
}

/** Running totals: diesel burned, generator hours, grid energy drawn. */
export function updateFuelAndGrid(s: State, genOut: number, gridSupply: number) {
  if (s.genOn && genOut > 0) {
    s.dieselL += genFuelLph(genOut) * STEP_H;
    s.genHours += STEP_H;
  } else if (s.genOn) {
    s.dieselL += genFuelLph(0) * STEP_H;
    s.genHours += STEP_H;
  }
  s.gridKWh += gridSupply * STEP_H;
}
