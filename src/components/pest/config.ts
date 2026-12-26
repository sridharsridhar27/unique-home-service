import type { RefObject } from "react";
import type { PestId } from "@/lib/site";

/** Seconds into the 4-step loop (written by the autoplay clock, read inside useFrame). */
export type Clock = RefObject<{ t: number }>;

/** Where the lens is, as a fraction of the stage (0 → 1), and until when the visitor is steering it. */
export type Lens = RefObject<{ x: number; y: number; manualUntil: number }>;

/** Inspect · Detect · Treat · Protected — 2.5 s each */
export const STEP = 2.5;
export const STEPS = 4;
export const DURATION = STEP * STEPS;
export const stepAt = (t: number) => Math.min(STEPS - 1, Math.floor(t / STEP));

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** 0 → 1 while the clock moves from a to b */
export const span = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

export type V3 = [number, number, number];

/** when the treatment reaches hiding spot i, and when the pests there are gone */
export const treatAt = (spot: number) => STEP * 2 + spot * 0.75 + 0.25;
export const goneAt = (spot: number) => STEP * 2 + spot * 0.75 + 0.4;
/** when the pin over spot i appears (Detect) and turns safe (Treat) */
export const foundAt = (spot: number) => STEP + spot * 0.75 + 0.4;
export const safeAt = (spot: number) => STEP * 2 + spot * 0.75 + 0.9;

/** how many hiding spots each scene reveals in Detect (0 = no number, e.g. "Ant trail & nest found") */
export const FOUND: Record<PestId, number> = { cockroach: 5, termite: 3, bedbug: 6, ant: 0, snake: 1, mosquito: 3 };
