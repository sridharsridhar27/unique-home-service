import type { RefObject } from "react";

/** Seconds into the 4-step loop (written by the page's clock, read inside useFrame). */
export type Clock = RefObject<{ t: number }>;
export type V3 = [number, number, number];

/** Your needs · Shortlist · Visit · Move in */
export const DURATIONS = [1.6, 2.0, 1.8, 2.2] as const;
export const STARTS = [0, DURATIONS[0], DURATIONS[0] + DURATIONS[1], DURATIONS[0] + DURATIONS[1] + DURATIONS[2]] as const;
export const TOTAL = STARTS[3] + DURATIONS[3];
export const stepAt = (t: number) => (t >= STARTS[3] ? 3 : t >= STARTS[2] ? 2 : t >= STARTS[1] ? 1 : 0);

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 → 1 (eased) while the clock moves from a to b */
export const span = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
