// The simulated farm: a 10,000-layer poultry house with grid, solar, battery
// and a diesel generator. Every number here is a modelling assumption that a
// real deployment would calibrate from the farm's own sensor data.

export const FARM = {
  name: "Demo layer farm, Ogun State",
  birds: 10_000,
  layRate: 0.85, // eggs per hen per day at full production

  // ---- House thermal model (first-order, lumped) ----
  /** How fast outside heat leaks in through walls and roof (per hour) */
  envelopeK: 0.6,
  /** How strongly the air exchanges heat with the building's thermal mass (per hour) */
  massCoupleAir: 0.8,
  /** How fast the thermal mass (floor, walls, water) follows the air (per hour) */
  massK: 0.12,
  /** Body heat from 10,000 birds: °C per hour the air warms if nothing removes it */
  birdHeat: 8,
  /** Strength of tunnel fans + evaporative cooling pads at full power (per hour) */
  coolK: 4,
  /** How far below outdoor air the evaporative pads can push the incoming air (°C) */
  padDrop: 10,
  /** Minimum ventilation for air quality, as a fraction of full fan power */
  minVent: 0.12,
  /** Fan setpoint (°C) when curtains/vents are open (typical farm) */
  setpointOpen: 28,
  /** Fan setpoint (°C) when curtains are down (typical farm): less airflow headroom */
  setpointCurtainsDown: 29.5,
  /** Ventilation floor when curtains are down (typical farm): habit, not an air-quality decision */
  minVentCurtainsDown: 0.04,

  // ---- Bird welfare thresholds (layers) ----
  comfortMax: 28,
  stressAt: 32, // panting, feed intake falls, egg output drops
  dangerAt: 35, // mortality begins

  // ---- Air quality (ammonia / CO2), well-mixed house air ----
  /** Air changes per hour contributed by ventilation level (0–1) */
  achVentCoef: 25,
  /** Air changes per hour from building leakage, always present */
  achLeak: 0.4,
  /** Ammonia generation base rate, ppm/h, before temperature and litter-wetness factors */
  nh3GenBase: 45,
  /** Ammonia generation rises this much per °C above 25 °C (floor at 0.3x) */
  nh3TempCoef: 0.05,
  /** Litter-wetness baseline multiplier on ammonia generation */
  litterWetnessBase: 0.6,
  /** How much extra litter wetness builds per unit of indoor RH above 65% */
  litterWetnessRhCoef: 1.2,
  /** CO2 generation, ppm/h, for the full flock of 10,000 birds */
  co2GenFull: 5500,
  /** Outdoor/fresh-air CO2 baseline, ppm */
  co2Baseline: 420,
  nh3StartPpm: 15,
  co2StartPpm: 1800,
  rhInStart: 0.85,
  nh3LimitPpm: 25,
  co2LimitPpm: 3000,
  /** Extra share of eggs lost while ammonia is above the limit */
  nh3EggLossExtra: 0.04,
  /** Broodshift's NH3-driven ventilation floor: floor rises above this ppm */
  nh3FloorPivot: 12,
  nh3FloorSlope: 25, // ppm per 1.0 of floor increase
  /** Broodshift's CO2-driven ventilation floor: floor rises above this ppm */
  co2FloorPivot: 2200,
  co2FloorSlope: 3000, // ppm per 1.0 of floor increase

  // ---- Humidity & evaporative pads ----
  /** Pad effectiveness denominator: clamp((1 - rhOut) / this, 0.15, 1) */
  padEffDenom: 0.45,
  padEffMin: 0.15,
  padEffMax: 1,
  /** Heat-driven fan level above which pads are wanted */
  padsWantedAbove: 0.25,
  /** Broodshift keeps pads off above this indoor RH, as long as it's not too hot */
  padsOffRhThreshold: 0.8,
  padsOffTempThreshold: 28,
  /** Indoor RH relaxation rate toward its target, per hour */
  rhRelaxRate: 3,
  rhFloor: 0.3,
  rhCeil: 0.98,
  /** Indoor RH target offset above outdoor RH */
  rhInOffset: 0.05,
  /** How much pads-on pulls indoor RH toward saturation */
  rhPadGain: 0.45,
  /** How much ventilation dries the indoor air */
  rhVentDry: 0.03,

  // ---- Electrical loads (kW) ----
  coolingKW: 12, // tunnel fans + pad pumps at full
  lightsKW: 1.5,
  feedersKW: 1.0,
  pumpKW: 3,
  millKW: 7,
  eggRoomKW: 2,
  miscKW: 0.5,

  /** Feed mill must run this many hours per day */
  millHoursNeeded: 2,

  // ---- Water ----
  tankCapL: 5_000,
  pumpLph: 2_000,
  /** Litres per bird per day in normal weather */
  waterPerBird: 0.25,
  /** The house is split into this many pens, each with its own water meter */
  pens: 4,
  /** A blocked drinker line still passes this fraction of normal flow */
  drinkerFaultFlowFactor: 0.72,
  /** Share of a pen's eggs lost while its drinker line is blocked (stress, not just water balance) */
  drinkerFaultEggLossShare: 0.3,
  /** Broodshift flags the fault once the pen drinks below this share of the other pens' average */
  drinkerAlertShareThreshold: 0.8,
  /** ...for this many continuous minutes */
  drinkerAlertMinutes: 30,
  /** Staff fix the line this long after Broodshift raises the alert (hours) */
  drinkerFixDelayH: 0.5,

  // ---- Dosing (electrolytes + vitamin C) ----
  /** Forecast peak temperature (°C) above which Broodshift doses the water */
  dosingPeakTempThreshold: 36,
  dosingStartH: 8,
  dosingEndH: 19,
  /** Dosing cuts heat-related mortality and the heat egg-drop to this fraction (assumption, common practice) */
  dosingHeatMultiplier: 0.65,

  // ---- Feed ----
  /** Grams of feed per bird per day (layers) */
  feedPerBirdG: 115,
  /** Each feeding session lasts this long (hours) */
  feedSessionH: 0.75,
  /** Digestion heat boost at the moment of feeding (tapers off over feedDigestH) */
  digestionHeatBoost: 0.2,
  digestionHeatTaperH: 3,

  // ---- Energy assets ----
  solarKWp: 15,
  batteryKWh: 40,
  /** Battery charge at the start of the simulated day, as a fraction of capacity. */
  batteryStartPct: 0.55,
  batteryMaxKW: 15,
  batteryMinPct: 0.15,
  batteryEff: 0.92,
  genRatedKW: 24, // 30 kVA set
  /** Generator fuel curve (HOMER default coefficients): L/h = a·rated + b·output */
  genFuelA: 0.08145,
  genFuelB: 0.246,
} as const;

export const DEFAULT_ASSUMPTIONS = {
  dieselPrice: 1_800, // conservative 2026 pump price (NBS peaked at ₦3,277 in May 2026)
  gridTariff: 150,
  birdValue: 9_000,
  cratePrice: 5_500,
};

/** Hours when the house lights are on (layers get ~16 h of light). */
export const lightsOn = (t: number) => t >= 4 && t < 20;

/** Automatic feeder runs. */
export const feedersOn = (t: number) =>
  (t >= 6 && t < 6.75) || (t >= 12 && t < 12.75) || (t >= 17 && t < 17.75);

/** Litres the flock drinks per hour, rising in the heat. */
export function waterDemandLph(t: number, tIn: number) {
  const dayShare = lightsOn(t) ? 0.92 / 16 : 0.08 / 8;
  const heatFactor = 1 + Math.max(0, tIn - 25) * 0.09;
  return FARM.birds * FARM.waterPerBird * dayShare * heatFactor;
}

export function genFuelLph(outputKW: number) {
  const finiteOutput = Number.isFinite(outputKW) ? clampOutput(outputKW, 0, FARM.genRatedKW) : 0;
  return FARM.genFuelA * FARM.genRatedKW + FARM.genFuelB * finiteOutput;
}

function clampOutput(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** Total feed delivered per day, kg, for the whole flock. */
export const DAILY_FEED_KG = (FARM.birds * FARM.feedPerBirdG) / 1000;

export interface FeedWindow {
  start: number;
  end: number;
}

/**
 * Feeding schedule. Typical farms feed three times out of habit. On hot days
 * Broodshift moves feeding to the cool hours (dawn, mid-morning, dusk, night)
 * and skips the hottest stretch of the day. Same total feed either way.
 */
export function feedSchedule(bs: boolean, hotDay: boolean): FeedWindow[] {
  const d = FARM.feedSessionH;
  if (bs && hotDay) {
    return [
      { start: 5, end: 5 + d },
      { start: 9, end: 9 + d },
      { start: 17.5, end: 17.5 + d },
      { start: 19.25, end: 19.25 + d },
    ];
  }
  return [
    { start: 6, end: 6 + d },
    { start: 12, end: 12 + d },
    { start: 17, end: 17 + d },
  ];
}

/** Feed rate (kg/h) while a session is running, so the day's total stays the same. */
export function feedRateKgH(schedule: FeedWindow[]) {
  if (schedule.length === 0) return 0;
  return DAILY_FEED_KG / schedule.length / FARM.feedSessionH;
}
