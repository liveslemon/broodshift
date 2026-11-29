// A believable multi-day trend, built from the two representative scenario
// runs (ordinary / heatwave) this prototype actually simulates, mixed in
// the 8-heatwave / 22-ordinary split used in docs/HOW-IT-WORKS.md's monthly
// projection, with small deterministic day-to-day variation. This is
// modelled history for the trend chart, not measured field data — the
// project has no live hardware yet.

import { runDay } from "./engine";
import { DEFAULT_ASSUMPTIONS } from "./farm";
import { SCENARIOS, withoutDrinkerFault } from "./scenarios";
import type { Assumptions, DaySummary } from "./types";

export interface DayRecord {
  date: string;
  isHeatwave: boolean;
  typical: DaySummary;
  broodshift: DaySummary;
}

function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function jitter(s: DaySummary, seed: number, amount = 0.1): DaySummary {
  const f1 = 1 + (rand(seed) - 0.5) * 2 * amount;
  const f2 = 1 + (rand(seed + 7) - 0.5) * 2 * amount;
  return {
    ...s,
    dieselL: Math.max(0, s.dieselL * f1),
    dieselNaira: Math.max(0, s.dieselNaira * f1),
    gridNaira: Math.max(0, s.gridNaira * f2),
    energyNaira: s.energyNaira * ((f1 + f2) / 2),
    totalCostNaira: Math.max(
      0,
      s.energyNaira * ((f1 + f2) / 2) + s.birdsLostNaira + s.cratesLostNaira,
    ),
  };
}

export function buildHistory(days = 14, assumptions: Assumptions = DEFAULT_ASSUMPTIONS): DayRecord[] {
  const safeDays = Number.isFinite(days) ? Math.max(0, Math.floor(days)) : 0;
  // Same assumption as the monthly projection: a blocked drinker line isn't
  // a daily event, so it's stripped from the days this trend is built from.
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

  const out: DayRecord[] = [];
  const today = new Date();
  for (let i = safeDays - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const seed = date.getFullYear() * 400 + date.getMonth() * 31 + date.getDate();
    const isHeatwave = rand(seed) < 8 / 30;
    const base = isHeatwave ? heat : ordinary;
    out.push({
      date: date.toISOString().slice(0, 10),
      isHeatwave,
      typical: jitter(base.typical, seed),
      broodshift: jitter(base.broodshift, seed + 1000),
    });
  }
  return out;
}
