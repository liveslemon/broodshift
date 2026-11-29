"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { naira } from "@/lib/format";
import { buildHistory, type DayRecord } from "@/lib/sim/history";
import { useSim } from "@/lib/sim/SimContext";

const W = 1000;
const H = 180;
const PAD = { l: 44, r: 10, t: 10, b: 22 };

/** Last 14 days of diesel cost, typical vs Broodshift — the trend line a
 * farm owner actually cares about, not just today's snapshot.
 *
 * buildHistory() anchors on today's date, so it's computed client-side
 * after mount rather than during render/prerender. */
export default function TrendChart() {
  const { assumptions } = useSim();
  const [history, setHistory] = useState<DayRecord[] | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only hydration; buildHistory() anchors on new Date(), which can't run during prerender
    setHistory(buildHistory(14, assumptions));
  }, [assumptions]);

  if (!history) return <Card className="h-[260px]" />;

  const maxVal = Math.max(...history.map((d) => Math.max(d.typical.dieselNaira, d.broodshift.dieselNaira)), 1);
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const bw = plotW / history.length;
  const y = (v: number) => (PAD.t + plotH - (v / maxVal) * plotH);

  const totalSaved = history.reduce((x, d) => x + (d.typical.totalCostNaira - d.broodshift.totalCostNaira), 0);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-[13px]">Illustrative 14-day diesel cost model</CardTitle>
        <span className="text-[12px] text-muted">
        Estimated net savings <span className="font-mono font-semibold text-fg">{naira(totalSaved, { compact: true })}</span>
        </span>
      </CardHeader>
      <CardContent>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full select-none">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(maxVal * f)} y2={y(maxVal * f)} stroke="#e4ddc9" />
            <text x={PAD.l - 6} y={y(maxVal * f) + 3} textAnchor="end" fontSize="9.5" fill="#2b3027" fontFamily="var(--font-mono)">
              {naira(maxVal * f, { compact: true })}
            </text>
          </g>
        ))}
        {history.map((d, i) => {
          const cx = PAD.l + i * bw;
          const bar = bw * 0.36;
          return (
            <g key={d.date}>
              <rect
                x={cx + bw / 2 - bar - 2}
                y={y(d.typical.dieselNaira)}
                width={bar}
                height={Math.max(0, y(0) - y(d.typical.dieselNaira))}
                fill="#7b4e38"
                opacity="0.75"
              />
              <rect
                x={cx + bw / 2 + 2}
                y={y(d.broodshift.dieselNaira)}
                width={bar}
                height={Math.max(0, y(0) - y(d.broodshift.dieselNaira))}
                fill="#4f6f52"
              />
              <text x={cx + bw / 2} y={H - 6} textAnchor="middle" fontSize="9" fill="#2b3027" fontFamily="var(--font-mono)">
                {d.date.slice(8)}
                {d.isHeatwave && "·"}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex items-center gap-4 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2 rounded-sm" style={{ background: "#7b4e38" }} /> Typical farm
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2 rounded-sm" style={{ background: "#4f6f52" }} /> Broodshift
        </span>
        <span>· marks a heatwave day</span>
      </div>
      <p className="mt-2 text-[10.5px] text-dim">
        Modelled from this farm&apos;s two representative scenarios (ordinary / heatwave) in the historical mix, not 14 days
        of field measurements — there is no live hardware yet.
      </p>
      </CardContent>
    </Card>
  );
}
