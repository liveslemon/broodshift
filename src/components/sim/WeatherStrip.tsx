import { Card, CardContent } from "@/components/ui/card";
import { useSim } from "@/lib/sim/SimContext";
import { SCENARIOS } from "@/lib/sim/scenarios";

/** Forecast vs. actual outdoor weather for today — the number the 05:00
 * planning decisions were made against, checked against what's actually
 * happened outside so far. Deliberately outdoor-vs-outdoor: the indoor
 * temperature is a controlled, managed number (shown elsewhere), not a
 * weather reading, so it doesn't belong in a forecast-accuracy check. */
export default function WeatherStrip() {
  const { scenarioId, runs, idx } = useSim();
  const fc = SCENARIOS[scenarioId].forecast;
  // Outdoor weather is identical for both controllers at a given scenario
  // and time — only indoor conditions differ — so either run's frames work.
  const outdoorFrames = runs.broodshift.frames;
  const outdoorPeakSoFar = outdoorFrames.slice(0, idx + 1).reduce((m, f) => Math.max(m, f.tOut), -Infinity);

  return (
    <Card size="sm">
      <CardContent className="flex items-center justify-between text-[12px]">
        <span className="text-muted">
          05:00 outdoor forecast: <span className="font-mono text-fg">{fc.peakTemp}°C</span> peak around{" "}
          <span className="font-mono text-fg">{fc.peakHour}:00</span>
        </span>
        <span className="text-muted">
          Outdoor actual, peak so far: <span className="font-mono text-fg">{outdoorPeakSoFar.toFixed(1)}°C</span>
        </span>
      </CardContent>
    </Card>
  );
}
