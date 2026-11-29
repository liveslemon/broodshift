// Core types for the Broodshift digital-twin simulation.

export type Mode = "typical" | "broodshift";

/** An operator's manual command to the generator, forcing it on or off
 * regardless of what the controller would otherwise decide. The engine
 * applies it; physical reality (a broken generator, or grid already up)
 * still wins. */
export interface GeneratorOverride {
  active: boolean;
  state: "on" | "off";
  by: string;
  at: number; // Date.now() when engaged, for display only
  sinceT: number; // simulated hour-of-day it was engaged at; the engine only applies it from here onward, never rewriting earlier readings
}

export type ScenarioId = "heatwave" | "heatwave_fault" | "ordinary" | "rainy";

export interface Assumptions {
  /** Diesel pump price, naira per litre */
  dieselPrice: number;
  /** Grid tariff paid by the farm, naira per kWh */
  gridTariff: number;
  /** Value of one laying hen, naira */
  birdValue: number;
  /** Price of one crate (30 eggs), naira */
  cratePrice: number;
}

export interface Scenario {
  id: ScenarioId;
  name: string;
  short: string;
  description: string;
  /** Outdoor temperature (°C) at hour t (0–24) */
  outdoor: (t: number) => number;
  /** Outdoor relative humidity 0–1 at hour t */
  humidity: (t: number) => number;
  /** Solar availability 0–1 at hour t */
  solar: (t: number) => number;
  /** Is the national grid supplying power at hour t? */
  gridUp: (t: number) => boolean;
  /** Is it raining at hour t? */
  rain?: (t: number) => boolean;
  /** What Broodshift's forecaster predicts in the morning */
  forecast: {
    peakTemp: number;
    peakHour: number;
    outageStart: number | null;
    outageEnd: number | null;
    outageProbability: number;
  };
  /** Optional generator breakdown window (hours) */
  genFault?: { start: number; end: number };
  /** Pen drinker-line blockage: which pen (1-based) and when it starts (hours) */
  drinkerFault?: { pen: number; start: number };
}

export type LoadKey =
  | "cooling"
  | "lights"
  | "feeders"
  | "pump"
  | "mill"
  | "eggRoom"
  | "misc";

export type SourceKey = "solar" | "grid" | "battery" | "generator";

export type AlertLevel = "info" | "action" | "warn" | "danger" | "good";

export interface SimEvent {
  t: number;
  level: AlertLevel;
  title: string;
  body?: string;
}

export interface Frame {
  t: number;
  tOut: number;
  tIn: number;
  gridUp: boolean;
  genOn: boolean;
  genBroken: boolean;
  blackout: boolean;
  coolingLevel: number;
  solarAvailKW: number;
  // Air quality
  nh3: number;
  co2: number;
  // Humidity / pads
  rhOut: number;
  rhIn: number;
  padsOn: boolean;
  // Climate habits
  curtainsDown: boolean;
  raining: boolean;
  // Water
  penWater: number[];
  // Feed
  feedKg: number;
  feeding: boolean;
  dosing: boolean;
  /** Power actually delivered to each load (kW) */
  loads: Record<LoadKey, number>;
  /** Loads that wanted power but were switched off / deferred */
  shed: LoadKey[];
  /** Where power came from (kW). Battery positive = discharging */
  supply: Record<SourceKey, number>;
  batteryCharge: number; // kW going into the battery
  socKWh: number;
  socPct: number;
  tankL: number;
  tankPct: number;
  // Cumulative counters
  dieselL: number;
  dieselNaira: number;
  gridKWh: number;
  gridNaira: number;
  genHours: number;
  birdsLost: number;
  cratesLost: number;
  heatStressMin: number;
  peakTIn: number;
  events: SimEvent[];
}

/** Per-run mutable state threaded through a single day's 5-minute steps. */
export interface State {
  tAir: number;
  tMass: number;
  soc: number; // kWh
  tank: number; // L
  millDone: number; // hours
  genOn: boolean;
  inverterTripped: boolean;
  typicalPumpOn: boolean;
  eggRoomOffFor: number; // hours
  outageFor: number; // hours since grid went down
  prevGrid: boolean;
  dieselL: number;
  gridKWh: number;
  genHours: number;
  birdsLost: number;
  eggsLost: number;
  heatStressMin: number;
  peakTIn: number;
  // Air quality
  nh3: number;
  co2: number;
  nh3OverMin: number;
  co2OverMin: number;
  peakNH3: number;
  peakCO2: number;
  // Humidity
  rhIn: number;
  // Drinker fault (Broodshift detection/fix state)
  lowFlowMin: number;
  penAlertAt: number | null;
  penFixedAt: number | null;
  // Feed
  feedKg: number;
  lastMealAt: number;
  flags: Record<string, boolean>;
}

export interface RunResult {
  mode: Mode;
  frames: Frame[];
  events: SimEvent[];
  summary: DaySummary;
}

export interface DaySummary {
  dieselL: number;
  dieselNaira: number;
  gridNaira: number;
  energyNaira: number;
  genHours: number;
  birdsLost: number;
  birdsLostNaira: number;
  cratesLost: number;
  cratesLostNaira: number;
  heatStressMin: number;
  peakTIn: number;
  nh3OverMin: number;
  co2OverMin: number;
  peakNH3: number;
  peakCO2: number;
  totalCostNaira: number;
}
