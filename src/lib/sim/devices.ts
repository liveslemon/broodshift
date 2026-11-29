// Device/sensor registry for the Devices page. Static metadata (what's
// installed, when, firmware/calibration) paired with simulated readings pulled
// from the current simulation frame — the metadata is illustrative seed
// data for this prototype, not a real fleet's install records.

export type ReadingKey =
  | "controller"
  | "tempRh"
  | "nh3"
  | "co2"
  | "pen1"
  | "pen2"
  | "pen3"
  | "pen4"
  | "tank"
  | "battery"
  | "inverter"
  | "generator";

export interface DeviceDef {
  id: string;
  name: string;
  type: "Controller" | "Sensor" | "Gateway";
  reading: ReadingKey;
  about: string;
  installed: string; // ISO date
  firmware?: string; // Controllers/gateways only
  lastCalibrated?: string; // ISO date — sensors only
  calibrationDueDays?: number; // sensors only
}

export const DEVICES: DeviceDef[] = [
  {
    id: "ESP32-7F2A",
    name: "Edge controller",
    type: "Controller",
    reading: "controller",
    about: "Runs the safety rules locally (fans, generator start) so the house stays protected even if the link drops.",
    installed: "2026-03-14",
    firmware: "v1.4.2",
  },
  {
    id: "TH-01",
    name: "House air temp/RH probe",
    type: "Sensor",
    reading: "tempRh",
    about: "Inside air temperature and relative humidity, read every few seconds.",
    installed: "2026-03-20",
    lastCalibrated: "2026-09-01",
    calibrationDueDays: 180,
  },
  {
    id: "GAS-NH3-01",
    name: "Ammonia sensor",
    type: "Sensor",
    reading: "nh3",
    about: "Electrochemical NH3 sensor driving the ventilation floor's air-quality rule.",
    installed: "2026-03-20",
    lastCalibrated: "2026-07-30",
    calibrationDueDays: 120,
  },
  {
    id: "GAS-CO2-01",
    name: "CO₂ sensor",
    type: "Sensor",
    reading: "co2",
    about: "Tracks CO₂ build-up, the other half of the air-quality ventilation rule.",
    installed: "2026-03-20",
    lastCalibrated: "2026-07-30",
    calibrationDueDays: 120,
  },
  {
    id: "FLOW-P1",
    name: "Pen 1 water flow meter",
    type: "Sensor",
    reading: "pen1",
    about: "Per-pen flow meter — catches a blocked drinker line within 30 minutes.",
    installed: "2026-03-20",
    lastCalibrated: "2026-09-11",
    calibrationDueDays: 365,
  },
  {
    id: "FLOW-P2",
    name: "Pen 2 water flow meter",
    type: "Sensor",
    reading: "pen2",
    about: "Per-pen flow meter — catches a blocked drinker line within 30 minutes.",
    installed: "2026-03-20",
    lastCalibrated: "2026-09-11",
    calibrationDueDays: 365,
  },
  {
    id: "FLOW-P3",
    name: "Pen 3 water flow meter",
    type: "Sensor",
    reading: "pen3",
    about: "Per-pen flow meter — catches a blocked drinker line within 30 minutes.",
    installed: "2026-03-20",
    lastCalibrated: "2026-09-11",
    calibrationDueDays: 365,
  },
  {
    id: "FLOW-P4",
    name: "Pen 4 water flow meter",
    type: "Sensor",
    reading: "pen4",
    about: "Per-pen flow meter — catches a blocked drinker line within 30 minutes.",
    installed: "2026-03-20",
    lastCalibrated: "2026-09-11",
    calibrationDueDays: 365,
  },
  {
    id: "LVL-TANK",
    name: "Overhead tank level sensor",
    type: "Sensor",
    reading: "tank",
    about: "Ultrasonic level sensor on the overhead tank.",
    installed: "2026-03-20",
  },
  {
    id: "BMS-01",
    name: "Battery management system",
    type: "Gateway",
    reading: "battery",
    about: "Reports state of charge and protects the battery's charge/discharge limits.",
    installed: "2026-03-14",
    firmware: "v2.1.0",
  },
  {
    id: "INV-01",
    name: "Hybrid inverter",
    type: "Gateway",
    reading: "inverter",
    about: "Switches between grid, solar and battery; reports combined power delivered to the house.",
    installed: "2026-03-14",
    firmware: "v3.0.4",
  },
  {
    id: "GEN-TEL-01",
    name: "Generator telemetry module",
    type: "Gateway",
    reading: "generator",
    about: "Reads generator output and engine-hours for the service-interval countdown.",
    installed: "2026-03-14",
    firmware: "v1.1.0",
  },
];

/** Spares a farm would keep on hand or order through an installer partner. */
export interface SparePart {
  id: string;
  name: string;
  fitsType: string;
}

export const SPARE_PARTS: SparePart[] = [
  { id: "part-nh3", name: "Ammonia sensor", fitsType: "Sensor" },
  { id: "part-co2", name: "CO₂ sensor", fitsType: "Sensor" },
  { id: "part-flow", name: "Water flow meter", fitsType: "Sensor" },
  { id: "part-tempRh", name: "Temp/RH probe", fitsType: "Sensor" },
  { id: "part-esp32", name: "Edge controller (ESP32 + relay board)", fitsType: "Controller" },
  { id: "part-bms", name: "Battery management module", fitsType: "Gateway" },
];
