"use client";

import { useEffect, useRef, useState } from "react";

/*
 * One repair "story" that loops while the service bay is on screen:
 *   0 fault     – the appliance struggles (warm air, red status)
 *   1 scan      – a scan line sweeps down; the shell turns into a blueprint (X-ray)
 *   2 diagnose  – faulty parts pulse amber, the diagnosis appears
 *   3 fix       – parts turn clean / green, readings count to healthy values
 *   4 done      – shell closes, appliance runs perfectly, "Fixed"
 * The 3D scene and the HTML screen both read the same clock, so they stay in sync.
 */
export const PHASES = ["fault", "scan", "diagnose", "fix", "done"] as const;
export type Phase = (typeof PHASES)[number];
export const DURATION = [1.5, 1.3, 1.9, 2.4, 2.8]; // seconds per phase (≈ 10 s loop)

export type Clock = { phase: number; t: number; p: number };

export const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** 0 = solid shell, 1 = full X-ray blueprint */
export function xray(c: Clock) {
  if (c.phase === 1) return ease(c.p);
  if (c.phase === 2 || c.phase === 3) return 1;
  if (c.phase === 4) return 1 - ease(clamp01(c.p * 2.2));
  return 0;
}
/** 0 = faulty, 1 = repaired */
export function fixed(c: Clock) {
  if (c.phase === 3) return ease(c.p);
  if (c.phase === 4) return 1;
  return 0;
}
/** amber pulse on faulty parts while diagnosing (and faintly while scanning) */
export function faultPulse(c: Clock, time: number) {
  const k = c.phase === 2 ? 1 : c.phase === 1 ? c.p * 0.5 : c.phase === 3 ? 1 - c.p : 0;
  return k * (0.55 + 0.45 * Math.sin(time * 9));
}

export function useBayTimeline(active: boolean) {
  const clock = useRef<Clock>({ phase: 0, t: 0, p: 0 });
  const [phase, setPhase] = useState(0);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!active) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const c = clock.current;
      // reduced motion: jump straight to the finished result and stay there
      if (reduced) {
        if (c.phase !== 4) {
          c.phase = 4;
          c.t = DURATION[4];
          c.p = 1;
          setPhase(4);
        }
        return;
      }
      c.t += dt;
      c.p = Math.min(1, c.t / DURATION[c.phase]);
      if (c.t >= DURATION[c.phase]) {
        c.phase = (c.phase + 1) % PHASES.length;
        c.t = 0;
        c.p = 0;
        setPhase(c.phase);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, run]);

  /** start the story again (e.g. after picking a different problem) */
  const restart = () => {
    clock.current = { phase: 0, t: 0, p: 0 };
    setPhase(0);
    setRun((r) => r + 1);
  };

  return { clock, phase, restart };
}
