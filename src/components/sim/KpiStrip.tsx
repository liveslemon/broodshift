import { Card } from "@/components/ui/card";
import { naira } from "@/lib/format";
import { costSoFar } from "@/lib/sim/results";
import type { Role } from "@/lib/sim/SimContext";
import type { Assumptions, Frame } from "@/lib/sim/types";

interface Props {
  broodshift: Frame;
  typical: Frame;
  assumptions: Assumptions;
  role: Role;
}

/** Headline numbers so far today, Broodshift vs the typical farm running the
 * same weather side by side. This is the "why does this matter" strip.
 *
 * Cost/savings figures are the farm's money — restricted to the owner view.
 * Technicians still get the operational KPIs (diesel, mortality) without
 * the naira figures layered on top. */
export default function KpiStrip({ broodshift, typical, assumptions, role }: Props) {
  const bsCost = costSoFar(broodshift, assumptions);
  const typCost = costSoFar(typical, assumptions);
  const saved = typCost - bsCost;
  const dieselSaved = typical.dieselL - broodshift.dieselL;
  const birdsSaved = typical.birdsLost - broodshift.birdsLost;

  const moneyItems: { label: string; value: string; sub?: string; accent?: string }[] = [
    { label: "Modelled cost so far", value: naira(bsCost, { compact: true }) },
    { label: "Typical farm estimate", value: naira(typCost, { compact: true }) },
    {
      label: "Estimated savings so far",
      value: naira(saved, { compact: true }),
      accent: saved >= 0 ? "text-leaf" : "text-danger",
    },
  ];
  const opsItems: { label: string; value: string; sub?: string; accent?: string }[] = [
    { label: "Modelled diesel saved", value: `${dieselSaved.toFixed(1)} L`, sub: `of ${typical.dieselL.toFixed(1)} L typical` },
    {
      label: "Mortality avoided",
      value: `${Math.round(Math.max(0, birdsSaved))}`,
      sub: birdsSaved > 0.5 ? `vs ${Math.round(typical.birdsLost)} lost (typical)` : "no losses either side yet",
    },
  ];
  const items = role === "owner" ? [...moneyItems, ...opsItems] : opsItems;

  return (
    <Card size="sm">
      <div className={`grid grid-cols-2 gap-2 px-4 ${role === "owner" ? "sm:grid-cols-5" : "sm:grid-cols-2"}`}>
        {items.map((it) => (
          <div key={it.label} className="px-1">
            <div className="text-[11.5px] text-muted">{it.label}</div>
            <div className={`font-mono text-lg font-semibold leading-tight ${it.accent ?? "text-fg"}`}>{it.value}</div>
            {it.sub && <div className="text-[10.5px] text-muted">{it.sub}</div>}
          </div>
        ))}
      </div>
      {role !== "owner" && <p className="px-5 pb-2 text-[10.5px] text-dim">Modelled cost and savings estimates are in the owner view.</p>}
      {role === "owner" && saved < 0 && (
        <p className="px-5 pb-2 text-[10.5px] text-dim">
          Modelled result so far: Broodshift spends a little more early (air-quality-driven ventilation overnight, then
          pre-cooling and pre-charging the battery) ahead of today&apos;s forecast grid cut. Savings land once that outage
          hits and the typical farm has to burn diesel.
        </p>
      )}
    </Card>
  );
}
