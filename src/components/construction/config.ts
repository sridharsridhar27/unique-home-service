import type { RefObject } from "react";
import type { BuildId } from "@/lib/site";

/** Seconds into the 4-step loop (written by the page's clock, read inside useFrame). */
export type Clock = RefObject<{ t: number }>;
export type V3 = [number, number, number];

/** how long each of the 4 steps lasts, per trade (laying bricks takes longer than marking out) */
export const DURATIONS: Partial<Record<BuildId, [number, number, number, number]>> = {
  masonry: [2.4, 3.8, 2.2, 3.0],
  tiles: [2.4, 2.8, 3.6, 2.8],
  painting: [2.8, 3.0, 3.2, 3.0],
  welding: [2.6, 3.6, 2.6, 3.4],
  demolition: [2.6, 3.8, 2.8, 2.6],
  renovation: [2.6, 2.8, 3.8, 3.6],
  epoxy: [2.6, 2.6, 3.6, 3.0],
};
const FALLBACK: [number, number, number, number] = [2.5, 2.5, 2.5, 2.5];

export function timeline(id: BuildId) {
  const d = DURATIONS[id] ?? FALLBACK;
  const starts = [0, d[0], d[0] + d[1], d[0] + d[1] + d[2]];
  const total = starts[3] + d[3];
  const stepAt = (t: number) => (t >= starts[3] ? 3 : t >= starts[2] ? 2 : t >= starts[1] ? 1 : 0);
  return { durations: d, starts, total, stepAt };
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 → 1 (eased) while the clock moves from a to b */
export const span = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** a little overshoot, for things that drop into place */
export const backOut = (v: number) => {
  const x = clamp01(v);
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
