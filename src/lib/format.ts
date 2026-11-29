export const naira = (n: number, opts: { compact?: boolean } = {}) => {
  const v = Math.round(n);
  if (opts.compact && Math.abs(v) >= 1_000_000) return `₦${(v / 1_000_000).toFixed(2)}m`;
  if (opts.compact && Math.abs(v) >= 10_000) return `₦${Math.round(v / 1000).toLocaleString("en-NG")}k`;
  return `₦${v.toLocaleString("en-NG")}`;
};

export const litres = (n: number) => `${n.toFixed(1)} L`;

export const pct = (n: number) => `${Math.round(n * 100)}%`;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function hexToRgb(h: string) {
  const x = parseInt(h.slice(1), 16);
  return [(x >> 16) & 255, (x >> 8) & 255, x & 255];
}

function mix(c1: string, c2: string, t: number) {
  const a = hexToRgb(c1);
  const b = hexToRgb(c2);
  const r = a.map((v, i) => Math.round(lerp(v, b[i], t)));
  return `rgb(${r[0]}, ${r[1]}, ${r[2]})`;
}

/** Map a colour scale [[value, hex], ...] at value v. */
export function scale(stops: [number, string][], v: number) {
  if (v <= stops[0][0]) return mix(stops[0][1], stops[0][1], 0);
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) {
      const [v0, c0] = stops[i - 1];
      const [v1, c1] = stops[i];
      return mix(c0, c1, (v - v0) / (v1 - v0));
    }
  }
  const last = stops[stops.length - 1][1];
  return mix(last, last, 0);
}

/** Text colour for a temperature readout: dark (normal) up to the heat-stress
 * threshold, then a clear warning brown, then critical red — no amber/yellow
 * stop, since that reads too light against a light background. */
export const tempText = (t: number) =>
  scale(
    [
      [31, "#14251e"],
      [32, "#7b4e38"],
      [35, "#b3402a"],
    ],
    t,
  );
