import { ArrowDown, ArrowRight, BatteryCharging, Fuel, House, PlugZap, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FARM } from "@/lib/sim/farm";
import type { Frame, SourceKey } from "@/lib/sim/types";

const SOURCES: {
  key: SourceKey;
  label: string;
  Icon: typeof Sun;
  color: string;
}[] = [
  { key: "solar", label: "Solar", Icon: Sun, color: "text-amber-700" },
  { key: "grid", label: "Utility grid", Icon: PlugZap, color: "text-cool" },
  { key: "battery", label: "Battery", Icon: BatteryCharging, color: "text-sky-700" },
  { key: "generator", label: "Generator", Icon: Fuel, color: "text-heat" },
];

function sourceStatus(key: SourceKey, f: Frame, kw: number) {
  if (key === "grid" && !f.gridUp) return "Unavailable";
  if (key === "generator" && f.genBroken) return "Fault";
  if (key === "generator" && f.genOn) return "Running";
  if (kw > 0.05) return "Supplying";
  if (key === "grid" && f.gridUp) return "Available";
  if (key === "battery" && f.batteryCharge > 0.05) return "Charging";
  return "Standby";
}

export default function PowerFlowDiagram({ f }: { f: Frame }) {
  const demand = Object.values(f.loads).reduce((total, kw) => total + kw, 0);
  const totalSupply = Object.values(f.supply).reduce((total, kw) => total + kw, 0);
  const hasShedLoads = f.shed.length > 0;
  const unavailableSources = SOURCES.filter(({ key }) =>
    (key === "grid" && !f.gridUp) || (key === "generator" && f.genBroken),
  ).length;
  const facilityStatus = f.blackout
    ? "Blackout"
    : hasShedLoads
      ? "Some loads paused"
      : "Loads supplied";

  return (
    <Card size="sm">
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="text-[13px]">Live power flow</CardTitle>
          <p className="mt-1 text-[11.5px] text-muted">Current supply sources and power delivered to the house.</p>
        </div>
        <Badge
          role="status"
          aria-live="polite"
          variant="outline"
          className={
            f.blackout
              ? "shrink-0 border-danger/30 bg-danger/5 text-danger"
              : hasShedLoads
                ? "shrink-0 border-heat/30 bg-heat/5 text-heat"
                : "shrink-0 border-leaf/25 bg-leaf/5 text-leaf"
          }
        >
          {facilityStatus}
        </Badge>
      </CardHeader>
      <CardContent>
        <div
          className="grid items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(220px,0.65fr)]"
          role="group"
          aria-label="Power sources and facility demand"
        >
          <div className="grid grid-cols-2 gap-2">
            {SOURCES.map(({ key, label, Icon, color }) => {
              const kw = f.supply[key];
              const status = sourceStatus(key, f, kw);
              return (
                <div key={key} className="rounded-lg border border-line bg-panel-2/40 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <Icon className={`size-4 shrink-0 ${color}`} aria-hidden="true" />
                      <span className="truncate text-[12px] font-medium text-fg">{label}</span>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`size-2 shrink-0 rounded-full ${
                        kw > 0.05 ? "bg-leaf" : status === "Fault" ? "bg-danger" : "bg-line"
                      }`}
                    />
                  </div>
                  <div className="mt-3 font-mono text-lg font-semibold leading-none text-fg" aria-label={`${label}: ${kw.toFixed(1)} kilowatts`}>
                    {kw.toFixed(1)} <span aria-hidden="true" className="text-xs font-medium text-muted">kW</span>
                  </div>
                  <div className="mt-2 text-[10.5px] text-muted">{status}</div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center text-dim" aria-hidden="true">
            <ArrowRight className="hidden size-5 lg:block" />
            <ArrowDown className="size-5 lg:hidden" />
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-line bg-panel-2/40 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <House className="size-4 text-fg" aria-hidden="true" />
                <span className="text-[12px] font-medium text-fg">Poultry house</span>
              </div>
              <span className="text-[10.5px] text-muted">{FARM.birds.toLocaleString()} birds</span>
            </div>
            <div className="my-4 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10.5px] text-muted">Supply</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-fg">{totalSupply.toFixed(1)} <span className="text-xs font-medium text-muted">kW</span></div>
              </div>
              <div>
                <div className="text-[10.5px] text-muted">House load</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-fg">{demand.toFixed(1)} <span className="text-xs font-medium text-muted">kW</span></div>
              </div>
            </div>
            <p className="text-[10.5px] text-muted">
              {unavailableSources === 0
                ? "No supply source is reporting a fault."
                : `${unavailableSources} source${unavailableSources === 1 ? " is" : "s are"} unavailable; check the status above.`}
            </p>
            {f.batteryCharge > 0.05 && (
              <div className="border-t border-line pt-2 text-[11px] text-muted">
                Battery charging at <span className="font-mono font-medium text-fg">{f.batteryCharge.toFixed(1)} kW</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
