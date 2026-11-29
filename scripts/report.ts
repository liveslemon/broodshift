import { runBoth, fmtClock, monthlyProjection } from "../src/lib/sim/engine";
import { SCENARIOS, withoutDrinkerFault } from "../src/lib/sim/scenarios";
import { DEFAULT_ASSUMPTIONS } from "../src/lib/sim/farm";

const a = DEFAULT_ASSUMPTIONS;
const res: Record<string, ReturnType<typeof runBoth>> = {};
for (const id of ["heatwave", "heatwave_fault", "ordinary", "rainy"] as const) {
  const r = runBoth(SCENARIOS[id], a);
  res[id] = r;
  console.log(`\n===== ${id} =====`);
  for (const m of ["typical", "broodshift"] as const) {
    const s = r[m].summary;
    console.log(m.padEnd(11), `diesel ${s.dieselL.toFixed(1)}L ₦${Math.round(s.dieselNaira)} grid ₦${Math.round(s.gridNaira)} gen ${s.genHours.toFixed(1)}h birds ${s.birdsLost} crates ${s.cratesLost} stress ${Math.round(s.heatStressMin)}min peak ${s.peakTIn.toFixed(1)} nh3>25 ${Math.round(s.nh3OverMin)}min (peak ${s.peakNH3.toFixed(0)}) co2>3000 ${Math.round(s.co2OverMin)}min (peak ${s.peakCO2.toFixed(0)}) total ₦${Math.round(s.totalCostNaira)}`);
  }
  if (process.argv[2] === id) {
    for (let i = 48; i < 289; i += 6) {
      const T = r.typical.frames[i], B = r.broodshift.frames[i];
      console.log(fmtClock(T.t), `out ${T.tOut.toFixed(1)} | T in ${T.tIn.toFixed(1)} soc ${(T.socPct*100).toFixed(0)} gen ${T.genOn?1:0} bo ${T.blackout?1:0} tank ${(T.tankPct*100).toFixed(0)} | B in ${B.tIn.toFixed(1)} soc ${(B.socPct*100).toFixed(0)} gen ${B.genOn?1:0} tank ${(B.tankPct*100).toFixed(0)} cool ${B.coolingLevel.toFixed(2)} shed ${B.shed.join(",")}`);
    }
    for (const m of ["typical", "broodshift"] as const) {
      console.log(`--- ${m} events`);
      for (const e of r[m].events) console.log(fmtClock(e.t), e.level, e.title, "|", e.body ?? "");
    }
  }
}
// Blocked drinkers aren't a daily event: the monthly projection uses the
// heatwave and ordinary scenarios with the drinker fault removed.
const heatNoFault = runBoth(withoutDrinkerFault(SCENARIOS.heatwave), a);
const ordinaryNoFault = runBoth(withoutDrinkerFault(SCENARIOS.ordinary), a);
const p = monthlyProjection(
  { typical: heatNoFault.typical.summary, broodshift: heatNoFault.broodshift.summary },
  { typical: ordinaryNoFault.typical.summary, broodshift: ordinaryNoFault.broodshift.summary },
);
console.log("\nmonthly", p);
