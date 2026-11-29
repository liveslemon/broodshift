// What needs attention right now, derived from current modelled readings rather than
// the historical event log — so the count (and the detail panel built from
// the same list) can go back down to zero once a condition clears, instead
// of only ever growing. One definition shared by the TopBar badge and the
// overview's action panel, so they can't quietly disagree about what
// counts as "active".

import { FARM } from "./farm";
import { GENERATOR_SERVICE_INTERVAL_HOURS, hoursUntilService } from "./maintenance";
import type { AlertLevel, Frame } from "./types";

export interface Issue {
  key: string;
  level: AlertLevel;
  title: string;
  detail: string;
  recommended: string;
}

/** Pen water flow at least 15% below the other pens' average — the same
 * threshold the engine uses to flag a blocked drinker line. */
function faultyPenIndex(penWater: number[]) {
  const max = Math.max(...penWater);
  return penWater.findIndex((v) => v < max * 0.85);
}

export function getActiveIssues(frame: Frame): Issue[] {
  const issues: Issue[] = [];

  if (frame.blackout) {
    issues.push({
      key: "blackout",
      level: "danger",
      title: "Blackout: fans have stopped",
      detail: "Battery is flat and the generator isn't covering the load. The house has no active cooling or ventilation.",
      recommended: "Get a technician to the generator and inverter now — this is the single most urgent state the house can be in.",
    });
  }

  if (frame.genBroken) {
    issues.push({
      key: "genBroken",
      level: "warn",
      title: "Generator is down",
      detail: "No backup power if the grid drops while it's broken.",
      recommended: "Dispatch a mechanic. Until it's fixed, battery and solar are the only backup — watch the battery gauge closely.",
    });
  }

  if (frame.nh3 > FARM.nh3LimitPpm) {
    issues.push({
      key: "nh3",
      level: "warn",
      title: `Ammonia above ${FARM.nh3LimitPpm} ppm`,
      detail: `Reading ${frame.nh3.toFixed(1)} ppm. Prolonged exposure stresses the birds' respiratory tract and depresses egg output.`,
      recommended: "Raise the ventilation floor, or check for wet litter / blocked exhaust if the fans are already at capacity.",
    });
  }

  if (frame.co2 > FARM.co2LimitPpm) {
    issues.push({
      key: "co2",
      level: "warn",
      title: `CO₂ above ${FARM.co2LimitPpm} ppm`,
      detail: `Reading ${Math.round(frame.co2)} ppm. Stale air at this level measurably affects feed conversion.`,
      recommended: "Increase minimum ventilation, especially if curtains are down for weather or night habit.",
    });
  }

  const faultyIdx = faultyPenIndex(frame.penWater);
  if (faultyIdx >= 0) {
    issues.push({
      key: "pen",
      level: "warn",
      title: `Pen ${faultyIdx + 1} drinking below the others`,
      detail: `${frame.penWater[faultyIdx].toFixed(1)} L/h vs ${Math.max(...frame.penWater).toFixed(1)} L/h in the best pen — looks like a blocked drinker line, not disease, since it's sudden and confined to one pen.`,
      recommended: "Send someone to check Pen " + (faultyIdx + 1) + "'s drinker line and clear the blockage.",
    });
  }

  if (frame.birdsLost >= 1) {
    issues.push({
      key: "mortality",
      level: "danger",
      title: `${Math.round(frame.birdsLost)} bird${Math.round(frame.birdsLost) === 1 ? "" : "s"} lost today`,
      detail: "Caretaker-logged mortality for today so far.",
      recommended: "Log the cause on the next walk-through (heat, disease, injury) so the pattern is traceable.",
    });
  }

  const serviceLeft = hoursUntilService(frame.genHours);
  if (serviceLeft < 30) {
    issues.push({
      key: "service",
      level: "action",
      title: `Generator service due in ${serviceLeft.toFixed(0)} h`,
      detail: `Serviced every ${GENERATOR_SERVICE_INTERVAL_HOURS} engine-hours.`,
      recommended: "Book the service now, before it's overdue and the generator becomes the single point of failure during an outage.",
    });
  }

  return issues;
}
