import type { TECH_SERVICE_IDS } from "@/lib/site";

/*
 * Per-service settings for the Technician X-ray bay (no 3D code here, so the page stays light).
 *   center / radius – what the camera frames
 *   readings        – two live readings that count from faulty → healthy (labels live in the dictionaries)
 *   defaultFocus    – parts that light up before a problem is picked
 *   problemFocus    – parts for each "common problem" (same order as the problems in the dictionaries)
 */
export type TechId = (typeof TECH_SERVICE_IDS)[number];
export type Reading = { from: number; to: number; unit: string; decimals: number };
export type TechConfig = {
  center: [number, number, number];
  radius: number;
  readings: [Reading, Reading];
  defaultFocus: string[];
  problemFocus: string[][];
};

export const TECH: Record<TechId, TechConfig> = {
  electrical: {
    center: [-0.35, 1.45, 0],
    radius: 1.3,
    readings: [
      { from: 186, to: 230, unit: "V", decimals: 0 },
      { from: 58, to: 100, unit: "%", decimals: 0 },
    ],
    defaultFocus: ["breaker", "wiring", "socket"],
    problemFocus: [["breaker"], ["socket", "wiring"], ["bulb", "wiring"], ["breaker", "busbar"]],
  },
  plumbing: {
    center: [-0.2, 1.2, 0],
    radius: 1.3,
    readings: [
      { from: 24, to: 0, unit: "/min", decimals: 0 },
      { from: 1.1, to: 3.0, unit: "bar", decimals: 1 },
    ],
    defaultFocus: ["joint", "tap", "drain"],
    problemFocus: [["tap"], ["joint"], ["drain"], ["valve", "joint"]],
  },
  acRo: {
    center: [-0.04, 1.02, 0],
    radius: 1.5,
    readings: [
      { from: 31, to: 18, unit: "°C", decimals: 0 },
      { from: 480, to: 45, unit: "ppm", decimals: 0 },
    ],
    defaultFocus: ["filter", "gas", "membrane"],
    problemFocus: [["filter", "gas"], ["drain"], ["coil", "blower"], ["carbon", "membrane"], ["sediment", "membrane"]],
  },
  washingMachine: {
    center: [-0.05, 0.62, 0],
    radius: 0.95,
    readings: [
      { from: 0, to: 1200, unit: "rpm", decimals: 0 },
      { from: 14, to: 2, unit: "min", decimals: 0 },
    ],
    defaultFocus: ["motor", "pump"],
    problemFocus: [["motor", "drum"], ["pump"], ["drum", "motor"], ["inlet"]],
  },
  fridge: {
    center: [0.05, 0.95, 0.3],
    radius: 1.05,
    readings: [
      { from: 12, to: 4, unit: "°C", decimals: 0 },
      { from: -2, to: -18, unit: "°C", decimals: 0 },
    ],
    defaultFocus: ["compressor", "gasket"],
    problemFocus: [["compressor", "thermostat"], ["thermostat", "frost"], ["gasket"], ["compressor", "condenser"]],
  },
  gasStove: {
    center: [0.2, 0.98, 0.05],
    radius: 0.98,
    readings: [
      { from: 55, to: 98, unit: "%", decimals: 0 },
      { from: 38, to: 0, unit: "ppm", decimals: 0 },
    ],
    defaultFocus: ["burner", "hose"],
    problemFocus: [["burner"], ["hose"], ["burner", "valve"], ["valve"]],
  },
  chimney: {
    center: [0, 1.4, 0.05],
    radius: 1.0,
    readings: [
      { from: 40, to: 100, unit: "%", decimals: 0 },
      { from: 78, to: 52, unit: "dB", decimals: 0 },
    ],
    defaultFocus: ["filter", "motor"],
    problemFocus: [["filter", "motor"], ["motor"], ["filter"], ["duct", "filter"]],
  },
  cctv: {
    center: [-0.15, 1.4, 0],
    radius: 1.35,
    readings: [
      { from: 1, to: 4, unit: "/ 4", decimals: 0 },
      { from: 360, to: 1080, unit: "p", decimals: 0 },
    ],
    defaultFocus: ["cable", "camera"],
    problemFocus: [["cable", "dvr"], ["camera"], ["dvr"], ["dvr", "power"]],
  },
  laptop: {
    center: [0, 1.12, 0.35],
    radius: 0.8,
    readings: [
      { from: 90, to: 12, unit: "s", decimals: 0 },
      { from: 38, to: 96, unit: "%", decimals: 0 },
    ],
    defaultFocus: ["ssd", "battery", "fan"],
    problemFocus: [["ssd", "ram"], ["battery"], ["fan"], ["screen"]],
  },
};
