import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FARM } from "@/lib/sim/farm";
import type { Frame, LoadKey } from "@/lib/sim/types";

const LOAD_MAX_KW: Record<LoadKey, number> = {
  cooling: FARM.coolingKW,
  lights: FARM.lightsKW,
  feeders: FARM.feedersKW,
  pump: FARM.pumpKW,
  mill: FARM.millKW,
  eggRoom: FARM.eggRoomKW,
  misc: FARM.miscKW,
};

const LOAD_LABEL: Record<LoadKey, string> = {
  cooling: "Tunnel fans + pads",
  lights: "House lights",
  feeders: "Feeders",
  pump: "Water pump",
  mill: "Feed mill",
  eggRoom: "Egg-room AC",
  misc: "Office & security",
};

function genStatus(f: Frame): { text: string; cls: string } {
  if (f.genBroken) return { text: "Fault", cls: "text-danger" };
  if (f.genOn) return { text: "Running", cls: "text-heat" };
  return { text: "Standby", cls: "text-dim" };
}

/** Where the power is coming from right now, where it's going, and the two
 * dispatchable assets (generator, battery) in enough detail to look like a
 * real SCADA panel. */
export default function PowerPanel({ f }: { f: Frame }) {
  const demand = (Object.keys(f.loads) as LoadKey[]).reduce((x, k) => x + f.loads[k], 0);
  const gen = genStatus(f);
  const battFlow = f.batteryCharge - f.supply.battery; // +charging, -discharging

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-[13px]">Power system</CardTitle>
        <span className="font-mono text-xs text-muted">{demand.toFixed(1)} kW demand</span>
      </CardHeader>
      <CardContent>
      {/* generator + battery detail */}
      <div className="mb-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-line bg-panel-2/50 p-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-dim">Generator</span>
            <span className={`text-[11px] font-medium ${gen.cls}`}>{gen.text}</span>
          </div>
          <div className="mt-1 font-mono text-sm font-semibold text-fg">
            {f.supply.generator.toFixed(1)} <span className="text-[11px] font-normal text-muted">/ {FARM.genRatedKW} kW</span>
          </div>
          <div className="text-[10.5px] text-muted">{f.genHours.toFixed(1)} h run today</div>
        </div>
        <div className="rounded-lg border border-line bg-panel-2/50 p-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-dim">Battery</span>
            <span className="font-mono text-[11px] text-fg">{Math.round(f.socPct * 100)}%</span>
          </div>
          <div className="mt-1 font-mono text-sm font-semibold" style={{ color: battFlow >= 0 ? "#4f6f52" : "#7b4e38" }}>
            {battFlow >= 0 ? "+" : ""}
            {battFlow.toFixed(1)} kW
          </div>
          <div className="text-[10.5px] text-muted">{battFlow >= 0 ? "charging" : "discharging"}</div>
        </div>
      </div>

      {/* per-load breakdown */}
      <div className="text-[11.5px] text-muted">Loads</div>
      <div className="mt-1.5 space-y-1">
        {(Object.keys(LOAD_LABEL) as LoadKey[]).map((k) => {
          const kw = f.loads[k];
          const max = LOAD_MAX_KW[k];
          const paused = f.shed.includes(k);
          const on = kw > 0.05;
          return (
            <div key={k} className="flex items-center gap-2 text-[12px]">
              <span className={`size-1.5 shrink-0 rounded-full ${paused ? "bg-heat" : on ? "bg-leaf" : "bg-line"}`} />
              <span className="w-[120px] shrink-0 truncate text-fg">{LOAD_LABEL[k]}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel-2">
                <div
                  className="h-full rounded-full bg-sage"
                  style={{ width: `${Math.min(100, (kw / max) * 100)}%` }}
                />
              </div>
              <span className="w-[72px] shrink-0 text-right font-mono text-[11px] text-muted">
                {kw.toFixed(1)}/{max} kW
              </span>
              <span className={`w-[52px] shrink-0 text-right text-[10.5px] ${paused ? "text-heat" : on ? "text-leaf" : "text-dim"}`}>
                {paused ? "Paused" : on ? "On" : "Off"}
              </span>
            </div>
          );
        })}
      </div>
      </CardContent>
    </Card>
  );
}
