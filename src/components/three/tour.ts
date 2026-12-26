/**
 * Smart Home Tour — the 15 stops the hero camera visits (2s each, after a 1.7s intro).
 * Coordinates are in model space (the island's local space).
 * The house group sits at (-0.25, 0.05, -0.15) — interior targets already include that offset.
 *
 * az  = camera direction around the island in degrees (0 = front/+z, 90 = right/+x)
 * el  = camera height angle in degrees
 * fit = radius of the area to frame (smaller = closer)
 * open = lift the roof and turn the walls to glass so the rooms show
 * ms   = how long this stop stays (default TOUR_INTERVAL)
 */
import type { ServiceId } from "@/lib/site";

export type TourCategory = "cleaning" | "technical";

export type TourStop = {
  id: ServiceId;
  category: TourCategory;
  open: boolean;
  target: [number, number, number];
  az: number;
  el: number;
  fit: number;
  ms?: number;
};

export const TOUR: TourStop[] = [
  // ── Cleaning ──
  { id: "house", category: "cleaning", open: false, target: [0, 0.45, 0], az: 57, el: 25, fit: 2.6 },
  { id: "bathroom", category: "cleaning", open: true, target: [0.66, 0.52, 0.14], az: -42, el: 26, fit: 0.42, ms: 3000 },
  { id: "garden", category: "cleaning", open: false, target: [-0.98, 0.15, -1.3], az: -160, el: 50, fit: 0.66 },
  { id: "waterTank", category: "cleaning", open: false, target: [1.55, 1.12, -0.18], az: 66, el: 14, fit: 0.74 },
  { id: "sump", category: "cleaning", open: false, target: [1.62, -0.3, -0.05], az: 96, el: 10, fit: 0.8 },
  { id: "septic", category: "cleaning", open: false, target: [1.3, -0.32, 0.72], az: 58, el: 12, fit: 0.82 },
  // ── Technical ──
  { id: "electrical", category: "technical", open: false, target: [-1.52, 0.9, 0.24], az: -62, el: 10, fit: 0.92, ms: 3000 },
  { id: "plumbing", category: "technical", open: true, target: [-1.11, 0.42, -0.25], az: 66, el: 18, fit: 0.38 },
  { id: "acRo", category: "technical", open: true, target: [0.55, 0.9, -0.77], az: 4, el: 6, fit: 0.7 },
  { id: "washingMachine", category: "technical", open: true, target: [0.25, 0.37, -0.7], az: 10, el: 20, fit: 0.42 },
  { id: "fridge", category: "technical", open: true, target: [-1.03, 0.56, -0.73], az: 30, el: 16, fit: 0.55 },
  { id: "gasStove", category: "technical", open: true, target: [-0.63, 0.66, -0.75], az: 14, el: 46, fit: 0.36 },
  { id: "chimney", category: "technical", open: true, target: [-0.63, 1.02, -0.79], az: 18, el: 14, fit: 0.46 },
  { id: "cctv", category: "technical", open: false, target: [0.8, 1.52, 0.55], az: 44, el: 10, fit: 0.46 },
  { id: "laptop", category: "technical", open: true, target: [-1.05, 0.56, 0.3], az: 76, el: 34, fit: 0.36 },
];

export const TOUR_INTERVAL = 2000; // ms per stop
export const TOUR_INTRO = 1000; // ms of the overview (after the 3D home appears) before the tour starts
export const TOUR_HOLD = 8000; // ms the tour waits after the visitor taps something

/** how long a stop stays on screen */
export const stopDuration = (index: number) => TOUR[index]?.ms ?? TOUR_INTERVAL;
