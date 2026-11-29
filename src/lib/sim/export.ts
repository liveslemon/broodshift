// CSV export of a day's frames, for "download the data" realism.

import type { Frame } from "./types";

const COLUMNS: { key: string; get: (f: Frame) => string | number }[] = [
  { key: "time_h", get: (f) => f.t.toFixed(3) },
  { key: "temp_out_c", get: (f) => f.tOut.toFixed(2) },
  { key: "temp_in_c", get: (f) => f.tIn.toFixed(2) },
  { key: "rh_out_pct", get: (f) => Math.round(f.rhOut * 100) },
  { key: "rh_in_pct", get: (f) => Math.round(f.rhIn * 100) },
  { key: "nh3_ppm", get: (f) => f.nh3.toFixed(1) },
  { key: "co2_ppm", get: (f) => Math.round(f.co2) },
  { key: "grid_up", get: (f) => (f.gridUp ? 1 : 0) },
  { key: "generator_on", get: (f) => (f.genOn ? 1 : 0) },
  { key: "generator_broken", get: (f) => (f.genBroken ? 1 : 0) },
  { key: "battery_soc_pct", get: (f) => Math.round(f.socPct * 100) },
  { key: "tank_pct", get: (f) => Math.round(f.tankPct * 100) },
  { key: "supply_solar_kw", get: (f) => f.supply.solar.toFixed(2) },
  { key: "supply_grid_kw", get: (f) => f.supply.grid.toFixed(2) },
  { key: "supply_battery_kw", get: (f) => f.supply.battery.toFixed(2) },
  { key: "supply_generator_kw", get: (f) => f.supply.generator.toFixed(2) },
  { key: "diesel_l_cum", get: (f) => f.dieselL.toFixed(2) },
  { key: "grid_kwh_cum", get: (f) => f.gridKWh.toFixed(2) },
  { key: "birds_lost_cum", get: (f) => f.birdsLost.toFixed(2) },
  { key: "crates_lost_cum", get: (f) => f.cratesLost.toFixed(2) },
];

export function framesToCsv(frames: Frame[]): string {
  const header = COLUMNS.map((c) => c.key).join(",");
  const rows = frames.map((f) => COLUMNS.map((c) => c.get(f)).join(","));
  return [header, ...rows].join("\n");
}

/** Trigger a browser download of the given text as a file. */
export function downloadText(filename: string, text: string, mime = "text/csv") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
