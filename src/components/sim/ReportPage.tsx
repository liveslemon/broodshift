"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { naira } from "@/lib/format";
import { FARM } from "@/lib/sim/farm";
import { SCENARIOS } from "@/lib/sim/scenarios";
import { useSim } from "@/lib/sim/SimContext";

function Row({ label, typical, broodshift }: { label: string; typical: string; broodshift: string }) {
  return (
    <tr className="border-b border-line/60 print:break-inside-avoid">
      <th scope="row" className="py-1.5 text-left text-[12.5px] font-normal text-fg print:text-black">{label}</th>
      <td className="py-1.5 text-right font-mono text-[12.5px] text-muted print:text-black">{typical}</td>
      <td className="py-1.5 text-right font-mono text-[12.5px] font-semibold text-fg print:text-black">{broodshift}</td>
    </tr>
  );
}

/** A clean, print-friendly day report — the "download a PDF to show an
 * investor or auditor" artefact. Uses window.print(); no PDF library
 * needed, and it still looks right on screen. */
export default function ReportPage() {
  const { runs, scenarioId, assumptions, role, mode, override } = useSim();
  const scenario = SCENARIOS[scenarioId];
  const [generated, setGenerated] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time client-only hydration; new Date() can't run during prerender
  useEffect(() => setGenerated(new Date().toLocaleString("en-GB")), []);
  const typ = runs.typical.summary;
  const bs = runs.broodshift.summary;
  const costDifference = typ.totalCostNaira - bs.totalCostNaira;
  const temperatureDifference = bs.peakTIn - typ.peakTIn;

  if (role !== "owner") {
    return (
      <Card className="mx-auto max-w-[520px]">
        <CardContent className="py-8 text-center">
          <div className="text-[13px] font-medium text-fg">Owner view only</div>
          <p className="mt-2 text-[12.5px] text-muted">
            This report carries cost and savings figures. Switch to Owner view in Settings to open it.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-[760px]">
      <div className="mb-4 flex justify-end gap-2 print:hidden">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined") window.print();
          }}
          className="min-h-10 rounded-full bg-forest px-4 py-2 text-[12.5px] font-medium text-ivory hover:bg-forest/90"
        >
          Print / save as PDF
        </button>
      </div>

      <article className="rounded-xl border border-line bg-panel p-4 sm:p-8 print:rounded-none print:border-0 print:bg-white print:p-0">
        <header className="mb-5 flex flex-col gap-3 border-b border-line pb-4 sm:mb-6 sm:flex-row sm:items-start sm:justify-between print:break-inside-avoid">
          <div>
            <h1 className="text-lg font-semibold text-fg print:text-black">Broodshift — daily simulation report</h1>
            <div className="mt-1 text-[12.5px] text-muted print:text-black">{FARM.name} · {FARM.birds.toLocaleString("en-NG")} layers</div>
          </div>
          <div className="text-left text-[11.5px] text-muted sm:text-right print:text-black">
            <div>Generated {generated}</div>
            <div>Scenario: {scenario.name}</div>
          </div>
        </header>

        <div className="mb-4 rounded-lg border border-heat/30 bg-heat/5 px-3 py-2.5 text-[12px] text-fg print:break-inside-avoid print:bg-white print:text-black">
          <span className="font-semibold">Illustrative model output, not measured farm performance.</span>{" "}
          Both controller results use the same deterministic scenario and editable assumptions. No sensors or farm records
          are connected; the server API only computes counterfactual simulations.
          {override?.active && (
            <> A manual generator override ({override.state}) is active for the {mode === "broodshift" ? "Broodshift" : "typical farm"} run.</>
          )}
        </div>

        <p className="mb-4 text-[12.5px] text-muted print:text-black">{scenario.description}</p>

        <section aria-label="Headline results" className="mb-5 grid gap-3 sm:grid-cols-2 print:grid-cols-2 print:break-inside-avoid">
          <div className="rounded-lg border border-line bg-panel-2/50 p-3 print:bg-white">
            <div className="text-[10.5px] uppercase tracking-wider text-dim print:text-black">
              {costDifference > 0
                ? "Modelled cost reduction"
                : costDifference < 0
                  ? "Modelled extra cost"
                  : "No modelled cost difference"}
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-fg print:text-black">{naira(Math.abs(costDifference))}</div>
            <div className="mt-1 text-[11px] text-muted print:text-black">Broodshift compared with typical farm for this scenario</div>
          </div>
          <div className="rounded-lg border border-line bg-panel-2/50 p-3 print:bg-white">
            <div className="text-[10.5px] uppercase tracking-wider text-dim print:text-black">Peak indoor temperature</div>
            <div className="mt-1 font-mono text-xl font-semibold text-fg print:text-black">
              {bs.peakTIn.toFixed(1)}°C <span className="text-sm font-normal text-muted print:text-black">vs {typ.peakTIn.toFixed(1)}°C</span>
            </div>
            <div className="mt-1 text-[11px] text-muted print:text-black">
              {temperatureDifference === 0
                ? "No difference under Broodshift"
                : `${Math.abs(temperatureDifference).toFixed(1)}°C ${temperatureDifference < 0 ? "lower" : "higher"} under Broodshift`}
            </div>
          </div>
        </section>

        <div className="mb-6 overflow-x-auto">
          <table className="w-full min-w-[420px] table-fixed print:min-w-0">
            <caption className="mb-2 text-left text-[11px] text-dim print:text-black">
              Full-day modelled results · ₦ = Nigerian naira · h = hours
            </caption>
            <thead>
              <tr className="border-b border-line text-[10px] uppercase tracking-wider text-dim print:text-black">
                <th scope="col" className="w-2/5 py-2 text-left">Metric</th>
                <th scope="col" className="py-2 text-right">Typical farm</th>
                <th scope="col" className="py-2 text-right">Broodshift</th>
              </tr>
            </thead>
            <tbody>
              <Row label="Diesel burned" typical={`${typ.dieselL.toFixed(1)} L`} broodshift={`${bs.dieselL.toFixed(1)} L`} />
              <Row label="Diesel cost" typical={naira(typ.dieselNaira)} broodshift={naira(bs.dieselNaira)} />
              <Row label="Grid cost" typical={naira(typ.gridNaira)} broodshift={naira(bs.gridNaira)} />
              <Row label="Generator hours" typical={`${typ.genHours.toFixed(1)} h`} broodshift={`${bs.genHours.toFixed(1)} h`} />
              <Row label="Birds lost" typical={`${typ.birdsLost}`} broodshift={`${bs.birdsLost}`} />
              <Row label="Crates of eggs lost" typical={`${typ.cratesLost}`} broodshift={`${bs.cratesLost}`} />
              <Row label="Minutes above 32°C" typical={`${Math.round(typ.heatStressMin)}`} broodshift={`${Math.round(bs.heatStressMin)}`} />
              <Row label="Peak house temperature" typical={`${typ.peakTIn.toFixed(1)}°C`} broodshift={`${bs.peakTIn.toFixed(1)}°C`} />
              <Row label="Total cost of the day" typical={naira(typ.totalCostNaira)} broodshift={naira(bs.totalCostNaira)} />
            </tbody>
          </table>
        </div>

        <p className="mt-4 border-t border-line pt-4 text-[10.5px] text-dim print:text-black">
          Assumptions: diesel {naira(assumptions.dieselPrice)}/L · grid {naira(assumptions.gridTariff)}/kWh · hen{" "}
          {naira(assumptions.birdValue)} · crate {naira(assumptions.cratePrice)}. All figures are modelling assumptions for
          illustration, not field measurements — see docs/HOW-IT-WORKS.md.
        </p>
        <footer className="mt-3 text-[10px] text-dim print:text-black">
          Comparison covers one simulated 24-hour day for {FARM.name}. Results are scenario-dependent and should not be
          interpreted as a guarantee of savings or welfare outcomes.
        </footer>
      </article>
    </div>
  );
}
