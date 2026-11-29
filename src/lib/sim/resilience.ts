import { DEFAULT_ASSUMPTIONS, FARM } from "./farm";
import { runDay } from "./engine";
import { SCENARIOS } from "./scenarios";
import type { Frame, Mode, RunResult, Scenario, ScenarioId } from "./types";

export type WelfareBreach = "heat-stress" | "ammonia" | "co2" | "water";

const MIN_WATER_RESERVE_PCT = 0.15;

export interface ResilienceOutcome {
  mode: Mode;
  firstBreach: { at: number; kind: WelfareBreach } | null;
  heatStressMinutes: number;
  birdsLostByEndOfDay: number;
  dieselLitres: number;
  coolingKWhDuringOutage: number;
  batteryAtRestorationPct: number;
}

export interface ResilienceAnalysis {
  model: string;
  scenarioId: ScenarioId;
  outageStart: number;
  outageEnd: number;
  durationHours: number;
  outcomes: Record<Mode, ResilienceOutcome>;
}

export function analyzeOutage(scenarioId: ScenarioId, durationHours: number): ResilienceAnalysis {
  const scenario = SCENARIOS[scenarioId];
  const outageStart = scenario.forecast.outageStart;
  if (outageStart === null) throw new RangeError("The selected scenario has no scheduled outage.");
  const outageScenario = withOutageDuration(scenario, durationHours);
  const outageEnd = outageStart + durationHours;

  return {
    model: "broodshift-deterministic-simulation",
    scenarioId,
    outageStart,
    outageEnd,
    durationHours,
    outcomes: {
      typical: summarizeOutage(runDay("typical", outageScenario, DEFAULT_ASSUMPTIONS), outageStart, outageEnd),
      broodshift: summarizeOutage(runDay("broodshift", outageScenario, DEFAULT_ASSUMPTIONS), outageStart, outageEnd),
    },
  };
}

export function withOutageDuration(scenario: Scenario, durationHours: number) {
  const start = scenario.forecast.outageStart;
  if (start === null || !Number.isInteger(durationHours) || durationHours < 1 || start + durationHours > 24) {
    throw new RangeError("Outage duration must fit within the forecast day.");
  }
  const end = start + durationHours;

  return {
    ...scenario,
    description: `${scenario.short} conditions with a modelled ${durationHours}-hour grid outage from ${start}:00.`,
    forecast: {
      ...scenario.forecast,
      outageStart: start,
      outageEnd: end,
      outageProbability: 1,
    },
    gridUp: (t: number) => t < start || t >= end,
    drinkerFault: undefined,
  };
}

export function summarizeOutage(
  run: RunResult,
  start: number,
  end: number,
): ResilienceOutcome {
  const outageFrames = run.frames.filter((frame) => frame.t >= start && frame.t < end);
  const restorationFrame = run.frames.find((frame) => frame.t >= end) ?? run.frames.at(-1);
  const firstBreach = outageFrames.reduce<ResilienceOutcome["firstBreach"]>((first, frame) => {
    if (first) return first;
    const kind = findWelfareBreach(frame);
    return kind ? { at: frame.t, kind } : null;
  }, null);

  return {
    mode: run.mode,
    firstBreach,
    heatStressMinutes: outageFrames.filter((frame) => frame.tIn >= FARM.stressAt).length * 5,
    birdsLostByEndOfDay: run.summary.birdsLost,
    dieselLitres: run.summary.dieselL,
    coolingKWhDuringOutage:
      outageFrames.reduce((total, frame) => total + frame.loads.cooling * (5 / 60), 0),
    batteryAtRestorationPct: (restorationFrame?.socPct ?? 0) * 100,
  };
}

function findWelfareBreach(frame: Frame): WelfareBreach | null {
  if (frame.tIn >= FARM.stressAt) return "heat-stress";
  if (frame.nh3 >= FARM.nh3LimitPpm) return "ammonia";
  if (frame.co2 >= FARM.co2LimitPpm) return "co2";
  if (frame.tankPct <= MIN_WATER_RESERVE_PCT) return "water";
  return null;
}
