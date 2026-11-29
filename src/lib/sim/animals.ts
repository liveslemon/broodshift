// Animal management system.
//
// Owns the birds' physical world: the two-node house thermal model, indoor
// humidity, ammonia/CO2 (air quality), the water tank and its four pens, and
// the mortality/egg-loss consequences of heat, bad air, dehydration and a
// blocked drinker line. Knows nothing about where the power that runs the
// fans or the pump comes from — it's just told how much cooling and pumping
// it got.

import { FARM, waterDemandLph } from "./farm";
import type { State } from "./types";
import { clamp, STEP_H } from "./util";

export interface ThermalInputs {
  tOut: number;
  rhOut: number;
  coolingKWApplied: number;
  padsOn: boolean;
  alive: number;
  hoursSinceMeal: number;
}

export interface ThermalResult {
  actualCool: number;
  padEff: number;
}

/**
 * Advance the house's two-node thermal model (air + thermal mass) and
 * indoor humidity by one step, given how much cooling (kW, of
 * FARM.coolingKW max) was actually delivered this step.
 */
export function updateThermal(s: State, i: ThermalInputs): ThermalResult {
  const actualCool = FARM.coolingKW > 0 ? i.coolingKWApplied / FARM.coolingKW : 0;

  // Evaporative pads lose effectiveness as outdoor air gets more humid
  const padEff = clamp((1 - i.rhOut) / FARM.padEffDenom, FARM.padEffMin, FARM.padEffMax);
  const padAir = i.padsOn ? i.tOut - FARM.padDrop * padEff : i.tOut;

  // Indoor RH relaxes toward a target set by outdoor RH, pads and ventilation
  const rhTarget = clamp(
    i.rhOut +
      FARM.rhInOffset +
      (i.padsOn ? FARM.rhPadGain * (1 - i.rhOut) * Math.min(1, actualCool * 1.3) : 0) -
      FARM.rhVentDry * actualCool,
    FARM.rhFloor,
    FARM.rhCeil,
  );
  s.rhIn = clamp(s.rhIn + FARM.rhRelaxRate * (rhTarget - s.rhIn) * STEP_H, FARM.rhFloor, FARM.rhCeil);

  // Digestion heat: birds run hotter for a few hours after a meal
  const digestionFactor =
    1 + FARM.digestionHeatBoost * Math.max(0, 1 - i.hoursSinceMeal / FARM.digestionHeatTaperH);
  const birdHeat = FARM.birdHeat * (i.alive / FARM.birds) * digestionFactor;

  const dAir =
    FARM.envelopeK * (i.tOut - s.tAir) +
    birdHeat +
    FARM.massCoupleAir * (s.tMass - s.tAir) -
    FARM.coolK * actualCool * Math.max(0, s.tAir - padAir);
  const dMass = FARM.massK * (s.tAir - s.tMass);
  s.tAir += dAir * STEP_H;
  s.tMass += dMass * STEP_H;
  s.peakTIn = Math.max(s.peakTIn, s.tAir);
  if (s.tAir > FARM.stressAt) s.heatStressMin += STEP_H * 60;

  // Ammonia and CO2 in the well-mixed house air
  const airChanges = FARM.achVentCoef * actualCool + FARM.achLeak;
  const litterWetness = FARM.litterWetnessBase + FARM.litterWetnessRhCoef * Math.max(0, s.rhIn - 0.65);
  const nh3Gen = FARM.nh3GenBase * Math.max(0.3, 1 + FARM.nh3TempCoef * (s.tAir - 25)) * litterWetness;
  s.nh3 = Math.max(0, s.nh3 + (nh3Gen - airChanges * s.nh3) * STEP_H);
  const co2Gen = FARM.co2GenFull * (i.alive / 10_000);
  s.co2 = Math.max(FARM.co2Baseline, s.co2 + (co2Gen - airChanges * (s.co2 - FARM.co2Baseline)) * STEP_H);
  s.peakNH3 = Math.max(s.peakNH3, s.nh3);
  s.peakCO2 = Math.max(s.peakCO2, s.co2);
  if (s.nh3 > FARM.nh3LimitPpm) s.nh3OverMin += STEP_H * 60;
  if (s.co2 > FARM.co2LimitPpm) s.co2OverMin += STEP_H * 60;

  return { actualCool, padEff };
}

export interface WaterResult {
  dry: boolean;
  penWater: number[];
}

/**
 * Advance the overhead water tank and its four pens by one step, given
 * pumping kW delivered. `faultPenIdx` (0-based) drinks at the fault flow
 * factor while `faultActive` is true.
 */
export function updateWater(
  s: State,
  t: number,
  alive: number,
  pumpKWApplied: number,
  faultPenIdx: number,
  faultActive: boolean,
): WaterResult {
  const baseRateLph = (waterDemandLph(t, s.tAir) * (alive / FARM.birds)) / FARM.pens;
  const penWater = Array.from({ length: FARM.pens }, (_, idx) =>
    faultActive && idx === faultPenIdx ? baseRateLph * FARM.drinkerFaultFlowFactor : baseRateLph,
  );
  const drinkL = penWater.reduce((x, y) => x + y, 0) * STEP_H;
  const pumpedL = pumpKWApplied > 0 ? ((FARM.pumpLph * pumpKWApplied) / FARM.pumpKW) * STEP_H : 0;
  s.tank = clamp(s.tank + pumpedL - drinkL, 0, FARM.tankCapL);
  return { dry: s.tank <= 1, penWater };
}

/** Heat-, ammonia-, drinker-fault- and dehydration-driven mortality and egg loss. */
export function updateMortalityAndEggs(
  s: State,
  dry: boolean,
  alive: number,
  doseMult: number,
  penLossShare: number,
) {
  let mortH = 0;
  if (s.tAir > FARM.dangerAt) mortH += doseMult * 0.003 * (s.tAir - FARM.dangerAt) ** 2;
  if (dry && s.tAir > 28) mortH += 0.002;
  const died = alive * mortH * STEP_H;
  s.birdsLost += died;

  const eggsPerHour = (alive * FARM.layRate) / 24;
  const heatDrop = clamp((s.tAir - 30) * 0.07, 0, 0.9) * doseMult;
  const nh3Drop = s.nh3 > FARM.nh3LimitPpm ? FARM.nh3EggLossExtra : 0;
  s.eggsLost +=
    (eggsPerHour * (heatDrop + nh3Drop + penLossShare) + (s.birdsLost * FARM.layRate) / 24) * STEP_H;
}
