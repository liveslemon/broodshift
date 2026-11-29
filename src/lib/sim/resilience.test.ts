import assert from "node:assert/strict";
import test from "node:test";
import { runDay } from "./engine";
import { DEFAULT_ASSUMPTIONS, FARM } from "./farm";
import { summarizeOutage, withOutageDuration } from "./resilience";
import { SCENARIOS } from "./scenarios";

test("outage counterfactual preserves the weather and forecast window", () => {
  const scenario = withOutageDuration(SCENARIOS.heatwave, 4);

  assert.equal(scenario.outdoor(14), SCENARIOS.heatwave.outdoor(14));
  assert.equal(scenario.forecast.outageStart, 13);
  assert.equal(scenario.forecast.outageEnd, 17);
  assert.equal(scenario.gridUp(12.9), true);
  assert.equal(scenario.gridUp(13), false);
  assert.equal(scenario.gridUp(16.9), false);
  assert.equal(scenario.gridUp(17), true);
  assert.equal(scenario.drinkerFault, undefined);
});

test("outage duration must fit inside the simulated day", () => {
  assert.throws(() => withOutageDuration(SCENARIOS.ordinary, 6), RangeError);
  assert.throws(() => withOutageDuration(SCENARIOS.heatwave, 0), RangeError);
  assert.throws(() => withOutageDuration(SCENARIOS.heatwave, 1.5), RangeError);
});

test("outage results report breach timing and delivered cooling", () => {
  const outage = withOutageDuration(SCENARIOS.heatwave_fault, 6);
  const run = runDay("typical", outage, DEFAULT_ASSUMPTIONS);
  const result = summarizeOutage(run, 13, 19);

  assert.equal(result.mode, "typical");
  assert.ok(result.heatStressMinutes >= 0);
  assert.ok(result.coolingKWhDuringOutage > 0);
  assert.ok(result.batteryAtRestorationPct >= 0 && result.batteryAtRestorationPct <= 100);
  assert.equal(result.firstBreach?.kind, "heat-stress");
  assert.ok(result.firstBreach && result.firstBreach.at >= 13 && result.firstBreach.at < 19);
  assert.ok(run.summary.birdsLost >= 0 && run.summary.birdsLost <= FARM.birds);
});
