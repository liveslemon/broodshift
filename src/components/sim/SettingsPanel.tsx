import type { Assumptions } from "@/lib/sim/types";

export interface AssumptionField {
  key: keyof Assumptions;
  label: string;
  prefix?: string;
  suffix?: string;
  step: number;
  min: number;
  max: number;
}

export const ASSUMPTION_FIELDS: AssumptionField[] = [
  { key: "dieselPrice", label: "Diesel price", prefix: "₦", suffix: "/L", step: 50, min: 500, max: 4000 },
  { key: "gridTariff", label: "Grid tariff", prefix: "₦", suffix: "/kWh", step: 5, min: 50, max: 400 },
  { key: "birdValue", label: "Hen value", prefix: "₦", step: 500, min: 2000, max: 20000 },
  { key: "cratePrice", label: "Crate of eggs", prefix: "₦", step: 250, min: 2000, max: 12000 },
];
