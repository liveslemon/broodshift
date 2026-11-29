// Shared simulation-wide constants and small pure helpers.

export const STEP_H = 5 / 60; // 5-minute steps
export const STEPS = Math.round(24 / STEP_H);

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function fmtClock(t: number) {
  if (!Number.isFinite(t)) return "--:--";
  const normalised = ((t % 24) + 24) % 24;
  const totalMinutes = Math.round(normalised * 60);
  const hh = Math.floor(totalMinutes / 60) % 24;
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}
