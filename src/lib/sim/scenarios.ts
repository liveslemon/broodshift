import type { Scenario, ScenarioId } from "./types";

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Smooth daily temperature curve: coolest just before dawn, hottest mid-afternoon. */
function tempCurve(min: number, max: number, peakHour: number) {
  const mid = (min + max) / 2;
  const amp = (max - min) / 2;
  return (t: number) => mid + amp * Math.cos((2 * Math.PI * (t - peakHour)) / 24);
}

/** Smooth daily humidity curve: humid at night, driest at the heat peak. */
function humidityCurve(night: number, day: number, peakHour: number) {
  const mid = (night + day) / 2;
  const amp = (night - day) / 2;
  return (t: number) => mid - amp * Math.cos((2 * Math.PI * (t - peakHour)) / 24);
}

/** Clear-sky solar availability between ~06:30 and ~18:30. */
function solarCurve(cloud = 0) {
  return (t: number) => {
    if (t < 6.5 || t > 18.5) return 0;
    const s = Math.sin((Math.PI * (t - 6.5)) / 12);
    // light afternoon haze dent
    const haze = cloud > 0 ? 1 - cloud * Math.exp(-((t - 15.5) ** 2) / 1.2) : 1;
    return clamp(Math.pow(s, 1.25) * haze, 0, 1);
  };
}

const heatwave: Scenario = {
  id: "heatwave",
  name: "Heatwave + grid collapse",
  short: "Heatwave",
  description:
    "39 °C afternoon. The national grid collapses at 13:30 and stays down until 18:30.",
  outdoor: tempCurve(26, 39, 14.5),
  humidity: humidityCurve(0.9, 0.5, 14.5),
  solar: solarCurve(0.15),
  gridUp: (t) => !(t >= 13.5 && t < 18.5),
  forecast: {
    peakTemp: 39,
    peakHour: 14.5,
    outageStart: 13,
    outageEnd: 19,
    outageProbability: 0.7,
  },
  drinkerFault: { pen: 3, start: 17.5 },
};

const heatwaveFault: Scenario = {
  ...heatwave,
  id: "heatwave_fault",
  name: "Worst day: heatwave + grid collapse + generator breakdown",
  short: "Worst day",
  description:
    "Same heatwave and grid collapse, but the generator breaks down at 14:30, right at peak heat, and the mechanic only gets it running at 17:45.",
  genFault: { start: 14.5, end: 17.75 },
};

const ordinary: Scenario = {
  id: "ordinary",
  name: "Ordinary hot day",
  short: "Ordinary day",
  description:
    "34 °C afternoon. A short grid cut at 11:00 and a long evening cut from 19:00 to 23:00, like most weekdays.",
  outdoor: tempCurve(23, 34, 14.5),
  humidity: humidityCurve(0.92, 0.58, 14.5),
  solar: solarCurve(0.05),
  gridUp: (t) => !((t >= 11 && t < 12.5) || (t >= 19 && t < 23)),
  forecast: {
    peakTemp: 34,
    peakHour: 14.5,
    outageStart: 19,
    outageEnd: 23,
    outageProbability: 0.65,
  },
  drinkerFault: { pen: 3, start: 17.5 },
};

const rainy: Scenario = {
  id: "rainy",
  name: "Rainy day",
  short: "Rainy day",
  description:
    "22–29 °C and overcast. Rain falls 02:00–09:00 and again 15:30–17:00. A storm knocks the grid out 16:00–20:30.",
  outdoor: tempCurve(22, 29, 14.5),
  humidity: humidityCurve(0.97, 0.78, 14.5),
  solar: (t) => solarCurve(0)(t) * 0.55,
  rain: (t) => (t >= 2 && t < 9) || (t >= 15.5 && t < 17),
  gridUp: (t) => !(t >= 16 && t < 20.5),
  forecast: {
    peakTemp: 29,
    peakHour: 14.5,
    outageStart: 16,
    outageEnd: 21,
    outageProbability: 0.6,
  },
  drinkerFault: { pen: 3, start: 17.5 },
};

export const SCENARIOS: Record<ScenarioId, Scenario> = {
  heatwave,
  heatwave_fault: heatwaveFault,
  ordinary,
  rainy,
};

export const SCENARIO_LIST: Scenario[] = [heatwave, heatwaveFault, ordinary, rainy];

/**
 * A blocked drinker line isn't a daily occurrence — it's a once-off fault
 * scenario, not something to assume happens every single day in a monthly
 * or multi-day projection. Every place that averages or projects across
 * days (the monthly savings estimate, the 14-day trend) should run this
 * instead of the scenario directly, so they all share one assumption
 * instead of quietly disagreeing about it.
 */
export function withoutDrinkerFault(sc: Scenario): Scenario {
  return { ...sc, drinkerFault: undefined };
}
