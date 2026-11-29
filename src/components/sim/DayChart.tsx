"use client";

import { useState } from "react";
import { FARM } from "@/lib/sim/farm";
import type { Frame } from "@/lib/sim/types";

interface Props {
  frames: Frame[];
  idx: number;
  /** The morning forecast's predicted peak (°C) and when — drawn as a
   * quiet marker on the temperature tab so the actual curve visibly
   * confirms or misses it. Not labelled as "AI"; it just sits there. */
  forecast?: { peakTemp: number; peakHour: number };
}

const W = 1000;
const H = 220;
const PAD = { l: 44, r: 16, t: 14, b: 26 };
const T0 = 0;
const T1 = 24;
const PLOT_H = H - PAD.t - PAD.b;

const x = (t: number) => PAD.l + ((t - T0) / (T1 - T0)) * (W - PAD.l - PAD.r);

type MetricKey = "temp" | "nh3" | "co2" | "rh" | "pen3" | "diesel";

interface Metric {
  label: string;
  unit: string;
  get: (f: Frame) => number;
  domain: (frames: Frame[]) => [number, number];
  ticks: (d: [number, number]) => number[];
  thresholds?: { v: number; label: string; color: string }[];
  outside?: (f: Frame) => number;
}

const METRICS: Record<MetricKey, Metric> = {
  temp: {
    label: "Temperature",
    unit: "°C",
    get: (f) => f.tIn,
    domain: () => [22, 42],
    ticks: () => [24, 28, 32, 36, 40],
    thresholds: [
      { v: 32, label: "32 °C heat stress", color: "#7b4e38" },
      { v: 35, label: "35 °C birds die", color: "#b3402a" },
    ],
    outside: (f) => f.tOut,
  },
  nh3: {
    label: "Ammonia",
    unit: "ppm",
    get: (f) => f.nh3,
    domain: () => [0, 50],
    ticks: () => [0, 10, 20, 30, 40, 50],
    thresholds: [{ v: FARM.nh3LimitPpm, label: "25 ppm limit", color: "#b3402a" }],
  },
  co2: {
    label: "CO₂",
    unit: "ppm",
    get: (f) => f.co2,
    domain: () => [0, 6500],
    ticks: () => [0, 1500, 3000, 4500, 6000],
    thresholds: [{ v: FARM.co2LimitPpm, label: "3,000 ppm limit", color: "#b3402a" }],
  },
  rh: {
    label: "Humidity",
    unit: "%",
    get: (f) => f.rhIn * 100,
    domain: () => [20, 100],
    ticks: () => [20, 40, 60, 80, 100],
    thresholds: [
      { v: 50, label: "50% ideal band", color: "#436137" },
      { v: 70, label: "70% ideal band", color: "#436137" },
    ],
    outside: (f) => f.rhOut * 100,
  },
  pen3: {
    label: "Pen 3 water",
    unit: "L/h",
    get: (f) => f.penWater[2] ?? 0,
    domain: () => [0, 60],
    ticks: () => [0, 15, 30, 45, 60],
  },
  diesel: {
    label: "Diesel",
    unit: "L",
    get: (f) => f.dieselL,
    domain: (frames) => [0, Math.max(5, frames[frames.length - 1].dieselL) * 1.1],
    ticks: (d) => [0, d[1] / 2, d[1]],
  },
};

const TABS: { key: MetricKey; label: string }[] = [
  { key: "temp", label: "Temperature" },
  { key: "nh3", label: "Ammonia" },
  { key: "co2", label: "CO₂" },
  { key: "rh", label: "Humidity" },
  { key: "pen3", label: "Pen 3 water" },
  { key: "diesel", label: "Diesel" },
];

function path(frames: Frame[], upto: number, get: (f: Frame) => number, y: (v: number) => number) {
  let d = "";
  for (let i = 0; i < frames.length && i <= upto; i++) {
    const f = frames[i];
    d += `${d ? "L" : "M"}${x(f.t).toFixed(1)} ${y(get(f)).toFixed(1)}`;
  }
  return d;
}

function bands(frames: Frame[], test: (f: Frame) => boolean) {
  const out: [number, number][] = [];
  let start: number | null = null;
  for (const f of frames) {
    if (test(f) && start === null) start = f.t;
    if (!test(f) && start !== null) {
      out.push([start, f.t]);
      start = null;
    }
  }
  if (start !== null) out.push([start, T1]);
  return out;
}

/** A single farm's readings through the day so far: passive, no scrubbing. */
export default function DayChart({ frames, idx, forecast }: Props) {
  const [tab, setTab] = useState<MetricKey>("temp");
  const metric = METRICS[tab];
  const domain = metric.domain(frames);
  const yV = (v: number) => PAD.t + (1 - (v - domain[0]) / (domain[1] - domain[0])) * PLOT_H;
  const now = frames[idx];
  const gridDown = bands(frames, (f) => !f.gridUp);
  const genBroken = bands(frames, (f) => f.genBroken);

  return (
    <div>
      <div role="group" aria-label="Chart metric" className="mb-2 flex flex-wrap gap-1 rounded-lg border border-line bg-panel-2/50 p-1">
        {TABS.map((tb) => (
          <button
            key={tb.key}
            type="button"
            aria-pressed={tab === tb.key}
            onClick={() => setTab(tb.key)}
            className={`rounded-sm px-2.5 py-1 text-[11.5px] transition ${tab === tb.key ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}
          >
            {tb.label}
          </button>
        ))}
      </div>
      <div>
      <svg role="img" aria-label={`${metric.label} readings through the day up to ${Math.floor(now.t)}:${String(Math.round((now.t % 1) * 60)).padStart(2, "0")}`} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full select-none">
        {/* grid-down bands */}
        {gridDown.map(([a, b]) => (
          <g key={`g${a}`}>
            <rect x={x(a)} y={PAD.t} width={x(b) - x(a)} height={PLOT_H} fill="rgba(101,118,83,0.1)" />
            <text x={x(a) + 4} y={PAD.t + 11} fontSize="10" fill="#2b3027" fontFamily="var(--font-mono)">
              GRID DOWN
            </text>
          </g>
        ))}
        {genBroken.map(([a, b]) => (
          <g key={`f${a}`}>
            <rect x={x(a)} y={PAD.t + 16} width={x(b) - x(a)} height={6} fill="rgba(179,64,42,0.55)" rx="2" />
            <text x={x(a) + 4} y={PAD.t + 33} fontSize="10" fill="#b3402a" fontFamily="var(--font-mono)">
              GENERATOR BROKEN
            </text>
          </g>
        ))}

        {/* Morning outdoor-forecast marker. Coloured to match the dashed
            outdoor-actual line (not the solid indoor one) since that's the
            series it's actually checking — an outdoor forecast has no
            business being read against a controlled indoor temperature. */}
        {tab === "temp" && forecast && (
          <g opacity="0.8">
            <line x1={PAD.l} x2={W - PAD.r} y1={yV(forecast.peakTemp)} y2={yV(forecast.peakTemp)} stroke="#879b80" strokeDasharray="1.5 3" />
            <circle cx={x(forecast.peakHour)} cy={yV(forecast.peakTemp)} r="2.5" fill="#879b80" />
            <text x={x(forecast.peakHour) + 6} y={yV(forecast.peakTemp) - 5} fontSize="9.5" fill="#657653" fontFamily="var(--font-mono)">
              outdoor forecast
            </text>
          </g>
        )}

        {/* threshold lines */}
        {metric.thresholds?.map((th) => (
          <g key={th.v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={yV(th.v)} y2={yV(th.v)} stroke={th.color} strokeOpacity="0.45" strokeDasharray="4 4" />
            <text x={W - PAD.r - 4} y={yV(th.v) - 4} textAnchor="end" fontSize="10" fill={th.color} fontFamily="var(--font-mono)">
              {th.label}
            </text>
          </g>
        ))}

        {/* axes */}
        {metric.ticks(domain).map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={yV(v)} y2={yV(v)} stroke="#e4ddc9" />
            <text x={PAD.l - 8} y={yV(v) + 3} textAnchor="end" fontSize="10" fill="#2b3027" fontFamily="var(--font-mono)">
              {Math.round(v)}
              {metric.unit === "°C" ? "°" : ""}
            </text>
          </g>
        ))}
        {[0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24].map((h) => (
          <text key={h} x={x(h)} y={H - 8} textAnchor="middle" fontSize="10" fill="#2b3027" fontFamily="var(--font-mono)">
            {String(h % 24).padStart(2, "0")}:00
          </text>
        ))}

        {/* outside reference curve, when relevant */}
        {metric.outside && (
          <path d={path(frames, frames.length, metric.outside, yV)} stroke="#879b80" strokeWidth="1.5" strokeDasharray="5 5" fill="none" />
        )}

        {/* reading up to now */}
        <path d={path(frames, idx, metric.get, yV)} stroke="#4f6f52" strokeWidth="2.5" fill="none" strokeLinejoin="round" />

        {/* now cursor */}
        <line x1={x(now.t)} x2={x(now.t)} y1={PAD.t} y2={H - PAD.b} stroke="#14251e" strokeOpacity="0.35" />
        <circle cx={x(now.t)} cy={yV(metric.get(now))} r="4.5" fill="#d9a441" />
        {(() => {
          const nowVal = metric.get(now);
          const label = `${metric.unit === "°C" ? nowVal.toFixed(1) : Math.round(nowVal)}${metric.unit === "°C" ? "°" : ` ${metric.unit}`}`;
          const boxW = 15 + label.length * 6.2;
          const nearRight = x(now.t) + 10 + boxW > W - PAD.r;
          const bx = nearRight ? x(now.t) - 10 - boxW : x(now.t) + 10;
          const byCenter = yV(nowVal);
          const by = Math.min(Math.max(byCenter - 10, PAD.t), H - PAD.b - 20);
          return (
            <g>
              <rect x={bx} y={by} width={boxW} height={20} rx="3" fill="var(--color-panel)" stroke="#14251e1f" />
              <text x={bx + boxW / 2} y={by + 14} textAnchor="middle" fontSize="11" fontWeight="700" fill="#14251e" fontFamily="var(--font-mono)">
                {label}
              </text>
            </g>
          );
        })()}
      </svg>
      </div>
    </div>
  );
}
