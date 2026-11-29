// Overall performance: turns a finished day's frames into the headline
// numbers (cost, diesel, birds, eggs) and projects them out to a month.

import { FARM } from "./farm";
import type { Assumptions, DaySummary, Frame } from "./types";

/**
 * Running cost so far today, for any frame — the same definition the
 * end-of-day summary below uses, so a live KPI strip and the final report
 * never quietly disagree about what "cost" means. Credits battery charge
 * gained (or debits charge spent) relative to the day's starting state of
 * charge, at grid price, since that energy carries over to tomorrow.
 */
export function costSoFar(f: Frame, a: Assumptions, startSocKWh = FARM.batteryKWh * FARM.batteryStartPct) {
  const batteryCredit = (f.socKWh - startSocKWh) * a.gridTariff;
  const birdsLost = Math.round(f.birdsLost);
  const cratesLost = Math.round(f.cratesLost);
  return f.dieselNaira + f.gridNaira - batteryCredit + birdsLost * a.birdValue + cratesLost * a.cratePrice;
}

export function summarize(
  f: Frame,
  a: Assumptions,
  startSocKWh: number,
  nh3OverMin = 0,
  co2OverMin = 0,
  peakNH3 = f.nh3,
  peakCO2 = f.co2,
): DaySummary {
  const birdsLost = Math.round(f.birdsLost);
  const cratesLost = Math.round(f.cratesLost);
  // Energy left in the battery at midnight is carried to tomorrow: credit it at grid price
  const batteryCredit = (f.socKWh - startSocKWh) * a.gridTariff;
  const energyNaira = f.dieselNaira + f.gridNaira - batteryCredit;
  const birdsLostNaira = birdsLost * a.birdValue;
  const cratesLostNaira = cratesLost * a.cratePrice;
  return {
    dieselL: f.dieselL,
    dieselNaira: f.dieselNaira,
    gridNaira: f.gridNaira,
    energyNaira,
    genHours: f.genHours,
    birdsLost,
    birdsLostNaira,
    cratesLost,
    cratesLostNaira,
    heatStressMin: f.heatStressMin,
    peakTIn: f.peakTIn,
    nh3OverMin,
    co2OverMin,
    peakNH3,
    peakCO2,
    totalCostNaira: energyNaira + birdsLostNaira + cratesLostNaira,
  };
}

/**
 * Monthly projection: a mix of ordinary days and heatwave days.
 * Returns naira saved per month and Broodshift's 30% share.
 */
export function monthlyProjection(
  heat: { typical: DaySummary; broodshift: DaySummary },
  ordinary: { typical: DaySummary; broodshift: DaySummary },
  heatDays = 8,
) {
  const requestedHeatDays = Number.isFinite(heatDays) ? heatDays : 8;
  const boundedHeatDays = Math.max(0, Math.min(30, Math.round(requestedHeatDays)));
  const heatDayCount = boundedHeatDays;
  const ordDays = 30 - heatDayCount;
  const saved = (x: { typical: DaySummary; broodshift: DaySummary }) =>
    x.typical.totalCostNaira - x.broodshift.totalCostNaira;
  const dieselSaved = (x: { typical: DaySummary; broodshift: DaySummary }) =>
    x.typical.dieselL - x.broodshift.dieselL;
  const total = heatDayCount * saved(heat) + ordDays * saved(ordinary);
  return {
    heatDays: heatDayCount,
    ordDays,
    totalSaved: total,
    dieselLSaved: heatDayCount * dieselSaved(heat) + ordDays * dieselSaved(ordinary),
    broodshiftFee: total * 0.3,
    farmerKeeps: total * 0.7,
  };
}
