// Broodshift simulation engine.
//
// Orchestrates one 24-hour day of a 10,000-layer poultry house in 5-minute
// steps, twice: once with a typical farm's habits, and once with
// Broodshift's forecast-aware controller. Same building, same birds, same
// solar, battery and generator. Only the decisions differ.
//
// The per-step physics live in two separate systems this file ties
// together: ./energy (where the power comes from) and ./animals (what heat,
// air quality, water and feed do to the house and the birds). Overall-day
// results live in ./results.

import { FARM, feedRateKgH, feedSchedule, lightsOn } from "./farm";
import { decideGenerator, dispatchPower, gridChargeRequestKW, updateBatterySoc, updateFuelAndGrid, SHED_ORDER } from "./energy";
import { updateMortalityAndEggs, updateThermal, updateWater } from "./animals";
import { summarize, monthlyProjection } from "./results";
import { fmtClock, STEP_H, STEPS } from "./util";
import type {
  Assumptions,
  GeneratorOverride,
  LoadKey,
  Mode,
  RunResult,
  Scenario,
  SimEvent,
  State,
} from "./types";

export { STEP_H, STEPS, fmtClock, SHED_ORDER, summarize, monthlyProjection };

export function runDay(mode: Mode, sc: Scenario, a: Assumptions, override?: GeneratorOverride | null): RunResult {
  const s: State = {
    tAir: 27.5,
    tMass: 27.5,
    soc: FARM.batteryKWh * FARM.batteryStartPct,
    tank: FARM.tankCapL * 0.55,
    millDone: 0,
    genOn: false,
    inverterTripped: false,
    typicalPumpOn: false,
    eggRoomOffFor: 0,
    outageFor: 0,
    prevGrid: true,
    dieselL: 0,
    gridKWh: 0,
    genHours: 0,
    birdsLost: 0,
    eggsLost: 0,
    heatStressMin: 0,
    peakTIn: 0,
    nh3: FARM.nh3StartPpm,
    co2: FARM.co2StartPpm,
    nh3OverMin: 0,
    co2OverMin: 0,
    peakNH3: FARM.nh3StartPpm,
    peakCO2: FARM.co2StartPpm,
    rhIn: FARM.rhInStart,
    lowFlowMin: 0,
    penAlertAt: null,
    penFixedAt: null,
    feedKg: 0,
    lastMealAt: -10,
    flags: {},
  };

  const frames: RunResult["frames"] = [];
  const allEvents: SimEvent[] = [];
  const bs = mode === "broodshift";
  const fc = sc.forecast;

  for (let i = 0; i <= STEPS; i++) {
    const t = (i * 5) / 60;
    const events: SimEvent[] = [];
    const once = (key: string, ev: Omit<SimEvent, "t">) => {
      if (s.flags[key]) return;
      s.flags[key] = true;
      events.push({ t, ...ev });
    };

    const tOut = sc.outdoor(t);
    const rhOut = Math.min(1, Math.max(0, sc.humidity(t)));
    const raining = !bs && !!sc.rain && sc.rain(t);
    const curtainsDown = !bs && (raining || t < 6 || t >= 19.5);
    const solarAvail = FARM.solarKWp * sc.solar(t);
    const grid = sc.gridUp(t);
    const gridWasUp = i === 0 ? grid : s.prevGrid;
    s.prevGrid = grid;
    const genBroken = !!sc.genFault && t >= sc.genFault.start && t < sc.genFault.end;
    const socPct = s.soc / FARM.batteryKWh;
    const alive = FARM.birds - s.birdsLost;

    // Is Broodshift expecting an outage soon?
    const outageSoon =
      fc.outageStart !== null &&
      fc.outageProbability >= 0.5 &&
      t >= fc.outageStart - 4 &&
      t < (fc.outageEnd ?? fc.outageStart + 4);
    const hotDay = fc.peakTemp >= FARM.dosingPeakTempThreshold;

    // ------------------------------------------------------------------
    // 1. DECIDE: what does each load want right now?
    // ------------------------------------------------------------------
    // Typical farms only start the fans hard at 28 °C; curtains down at
    // night/rain relax that to 29.5 °C, out of habit, not air-quality sense.
    let setpoint = bs ? 27 : curtainsDown ? FARM.setpointCurtainsDown : FARM.setpointOpen;
    if (bs) {
      const preCoolWindow =
        hotDay && fc.outageStart !== null && t >= fc.outageStart - 3 && t < fc.outageStart + 1;
      if (preCoolWindow && grid) setpoint = 23;
      if (!grid) setpoint = 27.5; // coast: stay inside the comfort band, spend less
    }
    const heatFanLevel = Math.min(1, Math.max(0, (s.tAir - setpoint) / 2.5));

    // Evaporative pads: wanted once fans are working hard on heat alone.
    // Broodshift keeps them off when the air is already humid and birds aren't hot.
    let padsOn = heatFanLevel > FARM.padsWantedAbove;
    if (bs && s.rhIn > FARM.padsOffRhThreshold && s.tAir < FARM.padsOffTempThreshold) padsOn = false;

    // Ventilation floor: Broodshift reads NH3/CO2; the typical farm just has habits
    const ventFloor = bs
      ? Math.max(
          FARM.minVent,
          FARM.minVent + (s.nh3 - FARM.nh3FloorPivot) / FARM.nh3FloorSlope,
          FARM.minVent + (s.co2 - FARM.co2FloorPivot) / FARM.co2FloorSlope,
        )
      : curtainsDown
        ? FARM.minVentCurtainsDown
        : FARM.minVent;
    const coolingLevel = Math.min(1, Math.max(0, Math.max(heatFanLevel, ventFloor)));

    // Pump
    let pumpOn: boolean;
    if (bs) {
      const fillTarget = outageSoon && grid ? 0.98 : 0.6;
      if (!grid) pumpOn = s.tank < FARM.tankCapL * 0.15;
      else pumpOn = s.tank < FARM.tankCapL * fillTarget;
    } else {
      if (s.tank < FARM.tankCapL * 0.25) s.typicalPumpOn = true;
      if (s.tank > FARM.tankCapL * 0.95) s.typicalPumpOn = false;
      pumpOn = s.typicalPumpOn;
    }

    // Feed mill (needs 2 h/day)
    let millOn = false;
    if (s.millDone < FARM.millHoursNeeded) {
      if (bs) millOn = grid && t >= 9.5 && t < 20; // when solar is strong and grid is still up
      else millOn = t >= 12.5 && t < 14.5; // habit: after lunch
    }

    // Egg room AC
    let eggRoomOn = true;
    if (bs && !grid && s.outageFor < 3) eggRoomOn = false;

    // Feed sessions: same total feed either way; on hot days Broodshift moves
    // them to the cool hours and skips the midday stretch entirely.
    const schedule = feedSchedule(bs, hotDay);
    const feeding = schedule.some((w) => t >= w.start && t < w.end);
    const feedRateKgHour = feedRateKgH(schedule);

    // Dosing: electrolytes + vitamin C in the drinking water on hot days (Broodshift only)
    const dosing = bs && hotDay && t >= FARM.dosingStartH && t < FARM.dosingEndH;
    const doseMult = dosing ? FARM.dosingHeatMultiplier : 1;

    // Drinker-line fault bookkeeping
    const fault = sc.drinkerFault;
    const faultPenIdx = fault ? fault.pen - 1 : -1;
    const faultPhysicallyActive =
      !!fault && t >= fault.start && (bs ? s.penFixedAt === null || t < s.penFixedAt : true);

    const want: Record<LoadKey, number> = {
      cooling: FARM.coolingKW * coolingLevel,
      lights: lightsOn(t) ? FARM.lightsKW : 0,
      feeders: feeding ? FARM.feedersKW : 0,
      pump: pumpOn ? FARM.pumpKW : 0,
      mill: millOn ? FARM.millKW : 0,
      eggRoom: eggRoomOn ? FARM.eggRoomKW : 0,
      misc: FARM.miscKW,
    };
    const deferred: LoadKey[] = [];
    if (bs && !grid && !eggRoomOn) deferred.push("eggRoom");

    // Battery charging request from the grid (Broodshift pre-charges before outages)
    const gridChargeKW = gridChargeRequestKW(bs, grid, outageSoon, fc, hotDay, s.soc);

    // ------------------------------------------------------------------
    // 2. GENERATOR decision (energy system)
    // ------------------------------------------------------------------
    const { genStoppedByGrid } = decideGenerator(t, s, grid, genBroken, bs, socPct, events, once, override);

    // ------------------------------------------------------------------
    // 3. DISPATCH: match supply to demand (energy system)
    // ------------------------------------------------------------------
    const dispatch = dispatchPower(s, want, deferred, solarAvail, grid, gridChargeKW, bs);
    const { loads, solarUsed, solarSurplus, gridSupply, genOut, battOut, battIn, blackout } = dispatch;

    // Typical farm's first blackout is the dramatic moment
    if (!bs && blackout) {
      once("blackout", {
        level: "danger",
        title: "Inverter tripped: fans have stopped",
        body: "Battery is flat, the generator is down, and the inverter needs a manual reset. 10,000 birds are sealed inside a hot house.",
      });
    }

    // ------------------------------------------------------------------
    // 4. PHYSICS: battery (energy system), water/temperature/birds (animal system)
    // ------------------------------------------------------------------
    updateBatterySoc(s, battIn, battOut);

    if (feeding) {
      s.feedKg += feedRateKgHour * STEP_H;
      s.lastMealAt = t;
    }
    const hoursSinceMeal = t - s.lastMealAt;

    const { dry, penWater } = updateWater(s, t, alive, loads.pump, faultPenIdx, faultPhysicallyActive);
    updateThermal(s, { tOut, rhOut, coolingKWApplied: loads.cooling, padsOn, alive, hoursSinceMeal });
    const penLossShare = faultPhysicallyActive ? FARM.drinkerFaultEggLossShare / FARM.pens : 0;
    updateMortalityAndEggs(s, dry, alive, doseMult, penLossShare);

    // Running totals
    updateFuelAndGrid(s, genOut, gridSupply);
    if (millOn && loads.mill > 0) s.millDone = Math.min(FARM.millHoursNeeded, s.millDone + STEP_H);
    s.eggRoomOffFor = !eggRoomOn || loads.eggRoom === 0 ? s.eggRoomOffFor + STEP_H : 0;
    s.outageFor = grid ? 0 : s.outageFor + STEP_H;

    // Drinker-line fault: detect (Broodshift) and narrate
    if (fault) {
      if (bs) {
        if (faultPhysicallyActive) {
          const otherPenFlows = penWater.filter((_, idx) => idx !== faultPenIdx);
          const otherPensAverage =
            otherPenFlows.length > 0
              ? otherPenFlows.reduce((sum, flow) => sum + flow, 0) / otherPenFlows.length
              : 0;
          const faultPenRatio =
            otherPensAverage > 0 ? penWater[faultPenIdx] / otherPensAverage : 1;
          s.lowFlowMin =
            faultPenRatio < FARM.drinkerAlertShareThreshold
              ? s.lowFlowMin + STEP_H * 60
              : 0;
        } else {
          s.lowFlowMin = 0;
        }
        if (s.penAlertAt === null && s.lowFlowMin >= FARM.drinkerAlertMinutes) {
          s.penAlertAt = t;
          const dropPct = Math.round((1 - FARM.drinkerFaultFlowFactor) * 100);
          events.push({
            t,
            level: "warn",
            title: `Pen ${fault.pen} alert: drinker line blocked`,
            body: `Pen ${fault.pen} is drinking ${dropPct}% less than the other pens: the drop is sudden and in one pen, so it looks like a blocked drinker line, not disease.`,
          });
        }
        if (s.penAlertAt !== null && s.penFixedAt === null && t >= s.penAlertAt + FARM.drinkerFixDelayH) {
          s.penFixedAt = t;
          events.push({
            t,
            level: "good",
            title: `Pen ${fault.pen} back to normal`,
            body: "Staff cleared the blocked line. Water flow is back to the other pens' level.",
          });
        }
      } else {
        once("drinkerFault", {
          level: "warn",
          title: `Pen ${fault.pen}'s drinker line partly blocks`,
          body: "Nobody notices until the morning walk. It stays faulty for the rest of the day.",
        });
      }
    }

    // ------------------------------------------------------------------
    // 5. NARRATION: what each side "says"
    // ------------------------------------------------------------------
    if (bs) {
      if (t >= 5) {
        once("forecast", {
          level: "info",
          title: "Morning forecast",
          body:
            fc.outageStart !== null
              ? `Peak ${fc.peakTemp} °C around ${fmtClock(fc.peakHour)}. ${Math.round(fc.outageProbability * 100)}% chance of a grid cut from ${fmtClock(fc.outageStart)} (this demo's scripted scenario — a real deployment would learn this from the feeder's own outage history).`
              : `Peak ${fc.peakTemp} °C around ${fmtClock(fc.peakHour)}. Low outage risk.`,
        });
      }
      if (millOn) {
        once("mill", {
          level: "action",
          title: "Feed mill moved to the morning",
          body: "Running it now on grid and solar instead of after lunch, when the grid is likely to go.",
        });
      }
      if (hotDay) {
        once("feedMoved", {
          level: "action",
          title: "Feeding moved to the cool hours",
          body: "Dawn, mid-morning, dusk and night: nothing between 10:00 and 17:00 today.",
        });
      }
      if (gridChargeKW > 0 && grid) {
        once("precharge", {
          level: "action",
          title: "Charging battery and filling the water tank",
          body: "Topping up while grid power is still here.",
        });
      }
      if (setpoint === 23) {
        once("precool", {
          level: "action",
          title: "Pre-cooling the house to 23 °C",
          body: "Storing cold in the building's walls, floor and water, so it can coast through the outage.",
        });
      }
      if (dosing) {
        once("dosing", {
          level: "action",
          title: "Electrolytes + vitamin C added to the drinking water",
          body: "Hot day ahead: dosing from 08:00 to 19:00 cuts heat stress and the egg drop (assumption, based on common practice).",
        });
      }
      if (!padsOn && heatFanLevel > FARM.padsWantedAbove && s.rhIn > FARM.padsOffRhThreshold) {
        once("padsOff", {
          level: "action",
          title: "Cooling pads kept off: air already humid",
          body: `Indoor RH is ${Math.round(s.rhIn * 100)}%. Fans only, no evaporative cooling, until the birds actually need it.`,
        });
      }
      if (ventFloor > FARM.minVent + 0.01 && coolingLevel <= ventFloor + 0.01) {
        once("airQualityVent", {
          level: "action",
          title: "Ventilation up for air quality",
          body: `NH₃ ${s.nh3.toFixed(0)} ppm, CO₂ ${s.co2.toFixed(0)} ppm: raising the fan floor to keep the air clear.`,
        });
      }
      if (!grid && gridWasUp) {
        events.push({
          t,
          level: "warn",
          title: "Grid down",
          body: `Running on solar + battery (${Math.round(socPct * 100)}%). Egg-room AC paused, generator on standby. House ${s.tAir.toFixed(1)} °C.`,
        });
      }
      if (grid && !gridWasUp) {
        events.push({
          t,
          level: "good",
          title: "Grid restored",
          body: `Diesel burned so far today: ${s.dieselL.toFixed(1)} L.`,
        });
      }
    } else {
      if (!grid && gridWasUp) {
        events.push({
          t,
          level: "warn",
          title: "Grid down",
          body: "Everything switches to the inverter: fans, feed mill, egg-room AC, pump.",
        });
      }
      if (grid && !gridWasUp) {
        events.push({
          t,
          level: "info",
          title: genStoppedByGrid ? "Grid restored: generator switched off" : "Grid restored",
          body: `Diesel burned so far today: ${s.dieselL.toFixed(1)} L.`,
        });
      }
      if (curtainsDown) {
        once(raining ? "curtainsRain" : "curtainsNight", {
          level: "info",
          title: "Curtains down, fans to minimum",
          body: raining
            ? "Keeping the rain out means less airflow too."
            : "Evening habit: curtains down overnight, fans to the minimum.",
        });
      }
      if (s.nh3 > FARM.nh3LimitPpm) {
        once("nh3High", {
          level: "warn",
          title: "Ammonia above 25 ppm: strong smell in the house",
          body: `NH₃ reached ${s.nh3.toFixed(0)} ppm.`,
        });
      }
      if (s.co2 > FARM.co2LimitPpm) {
        once("co2High", {
          level: "warn",
          title: "Stale air: CO₂ above 3,000 ppm",
          body: `CO₂ reached ${s.co2.toFixed(0)} ppm.`,
        });
      }
      if (s.tAir > FARM.dangerAt) {
        once("danger", {
          level: "danger",
          title: `House above ${FARM.dangerAt} °C: birds are dying`,
          body: "Heat stroke sets in. Staff rush to open curtains and pour water.",
        });
      }
    }

    s.flags["_"] = true;
    allEvents.push(...events);

    frames.push({
      t,
      tOut,
      tIn: s.tAir,
      gridUp: grid,
      genOn: s.genOn && genOut > 0,
      genBroken,
      blackout,
      coolingLevel: FARM.coolingKW > 0 ? loads.cooling / FARM.coolingKW : 0,
      solarAvailKW: solarAvail,
      nh3: s.nh3,
      co2: s.co2,
      rhOut,
      rhIn: s.rhIn,
      padsOn,
      curtainsDown,
      raining,
      penWater,
      feedKg: s.feedKg,
      feeding,
      dosing,
      loads,
      shed: dispatch.deferred,
      supply: { solar: solarUsed + Math.min(solarSurplus, battIn), grid: gridSupply, battery: battOut, generator: genOut },
      batteryCharge: battIn,
      socKWh: s.soc,
      socPct: s.soc / FARM.batteryKWh,
      tankL: s.tank,
      tankPct: s.tank / FARM.tankCapL,
      dieselL: s.dieselL,
      dieselNaira: s.dieselL * a.dieselPrice,
      gridKWh: s.gridKWh,
      gridNaira: s.gridKWh * a.gridTariff,
      genHours: s.genHours,
      birdsLost: s.birdsLost,
      cratesLost: s.eggsLost / 30,
      heatStressMin: s.heatStressMin,
      peakTIn: s.peakTIn,
      events,
    });
  }

  const last = frames[frames.length - 1];
  const startSoc = FARM.batteryKWh * FARM.batteryStartPct;
  return {
    mode,
    frames,
    events: allEvents,
    summary: summarize(last, a, startSoc, s.nh3OverMin, s.co2OverMin, s.peakNH3, s.peakCO2),
  };
}

export function runBoth(sc: Scenario, a: Assumptions) {
  return { typical: runDay("typical", sc, a), broodshift: runDay("broodshift", sc, a) };
}
