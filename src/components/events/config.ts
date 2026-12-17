import type { RefObject } from "react";

/** Seconds into the 4-step loop (written by the page's clock, read inside useFrame). */
export type Clock = RefObject<{ t: number }>;
export type V3 = [number, number, number];

/** Plan · Decorate · Serve · Capture */
export const DURATIONS = [1.8, 2.6, 2.2, 2.4] as const;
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
/** a little overshoot, for things that pop into place */
export const backOut = (v: number) => {
  const x = clamp01(v);
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
/** a tiny seeded random, so the confetti and balloons look the same on every visit */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
