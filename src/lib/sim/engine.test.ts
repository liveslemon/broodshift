import assert from "node:assert/strict";
import test from "node:test";
import { runDay, fmtClock } from "./engine";
import { FARM, DEFAULT_ASSUMPTIONS, feedRateKgH } from "./farm";
import { SCENARIOS } from "./scenarios";
import { costSoFar, monthlyProjection } from "./results";
import { buildHistory } from "./history";

test("simulates a full day in five-minute frames", () => {
  const result = runDay("broodshift", SCENARIOS.heatwave, DEFAULT_ASSUMPTIONS);

  assert.equal(result.frames.length, 289);
  assert.equal(result.frames[0].t, 0);
  assert.equal(result.frames.at(-1)?.t, 24);
});

test("reflects the heatwave grid outage in frames", () => {
  const result = runDay("broodshift", SCENARIOS.heatwave, DEFAULT_ASSUMPTIONS);
  const outage = result.frames.find((frame) => frame.t === 13.5);

  assert.ok(outage);
  assert.equal(outage.gridUp, false);
});

test("keeps battery state within configured operating limits", () => {
  for (const scenario of Object.values(SCENARIOS)) {
    for (const mode of ["typical", "broodshift"] as const) {
      const { frames } = runDay(mode, scenario, DEFAULT_ASSUMPTIONS);
      for (const frame of frames) {
        assert.ok(frame.socKWh >= FARM.batteryKWh * FARM.batteryMinPct - 1e-6);
        assert.ok(frame.socKWh <= FARM.batteryKWh + 1e-6);
      }
    }
  }
});

test("does not deliver generator power during a simulated generator fault", () => {
  const result = runDay("typical", SCENARIOS.heatwave_fault, DEFAULT_ASSUMPTIONS);
  const faultFrames = result.frames.filter((frame) => frame.genBroken);

  assert.ok(faultFrames.length > 0);
  assert.ok(faultFrames.every((frame) => !frame.genOn && frame.supply.generator === 0));
});

test("Broodshift reduces modelled diesel and losses on the worst-day scenario", () => {
  const typical = runDay("typical", SCENARIOS.heatwave_fault, DEFAULT_ASSUMPTIONS).summary;
  const broodshift = runDay("broodshift", SCENARIOS.heatwave_fault, DEFAULT_ASSUMPTIONS).summary;

  assert.ok(typical.dieselL > broodshift.dieselL);
  assert.ok(typical.birdsLost > broodshift.birdsLost);
});

test("manual generator override applies from its simulated activation time", () => {
  const override = {
    active: true,
    state: "on" as const,
    by: "test operator",
    at: 0,
    sinceT: 13.5,
  };
  const result = runDay("broodshift", SCENARIOS.heatwave, DEFAULT_ASSUMPTIONS, override);
  const forced = result.frames.find((frame) => frame.t === override.sinceT);
  const overrideEvent = result.events.find((event) => event.title === "Generator forced ON (manual override)");

  assert.ok(forced?.genOn);
  assert.equal(overrideEvent?.t, override.sinceT);
});

test("clock formatting remains valid at day boundaries and for rounded minutes", () => {
  assert.equal(fmtClock(0), "00:00");
  assert.equal(fmtClock(24), "00:00");
  assert.equal(fmtClock(-1), "23:00");
  assert.equal(fmtClock(23.999), "00:00");
  assert.equal(fmtClock(Number.NaN), "--:--");
});

test("live cost equals the same-day summary cost", () => {
  const result = runDay("broodshift", SCENARIOS.heatwave_fault, DEFAULT_ASSUMPTIONS);
  const last = result.frames.at(-1);

  assert.ok(last);
  assert.equal(costSoFar(last, DEFAULT_ASSUMPTIONS), result.summary.totalCostNaira);
});

test("monthly projection bounds and rounds the heat-day mix", () => {
  const heat = runDay("typical", SCENARIOS.heatwave, DEFAULT_ASSUMPTIONS).summary;
  const ordinary = runDay("typical", SCENARIOS.ordinary, DEFAULT_ASSUMPTIONS).summary;
  const runs = [
    monthlyProjection(
      { typical: heat, broodshift: heat },
      { typical: ordinary, broodshift: ordinary },
      -4,
    ),
    monthlyProjection(
      { typical: heat, broodshift: heat },
      { typical: ordinary, broodshift: ordinary },
      40,
    ),
    monthlyProjection(
      { typical: heat, broodshift: heat },
      { typical: ordinary, broodshift: ordinary },
      8.6,
    ),
  ];

  assert.equal(runs[0].heatDays, 0);
  assert.equal(runs[0].ordDays, 30);
  assert.equal(runs[1].heatDays, 30);
  assert.equal(runs[1].ordDays, 0);
  assert.equal(runs[2].heatDays, 9);
  assert.equal(runs[2].ordDays, 21);
});

test("Broodshift detects and fixes a drinker fault at the configured threshold", () => {
  const result = runDay("broodshift", SCENARIOS.heatwave, DEFAULT_ASSUMPTIONS);
  const alert = result.events.find((event) => event.title.includes("Pen 3 alert"));
  const fixed = result.events.find((event) => event.title === "Pen 3 back to normal");

  assert.ok(alert);
  assert.ok(fixed);
  assert.equal(fixed.t, alert.t + FARM.drinkerFixDelayH);
});

test("empty feed schedules deliver no feed rate and history returns no records for zero days", () => {
  assert.equal(feedRateKgH([]), 0);
  assert.deepEqual(buildHistory(0, DEFAULT_ASSUMPTIONS), []);
});
