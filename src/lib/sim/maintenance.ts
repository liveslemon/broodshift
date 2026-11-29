// Generator service-interval tracking, used by the Overview page's
// "equipment due" widget. A modelling assumption, like the rest of farm.ts:
// stands in for engine-hours a real deployment would read off the
// generator's own telemetry.

/** Engine-hours logged before this prototype's simulated day started. */
export const GENERATOR_HOURS_SINCE_LAST_SERVICE_SEED = 61.5;
export const GENERATOR_SERVICE_INTERVAL_HOURS = 250;

export function hoursUntilService(todaysGenHours: number) {
  const since = GENERATOR_HOURS_SINCE_LAST_SERVICE_SEED + todaysGenHours;
  return Math.max(0, GENERATOR_SERVICE_INTERVAL_HOURS - since);
}
