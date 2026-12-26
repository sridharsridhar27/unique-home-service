"use client";

import { useCallback, useRef, useState } from "react";
import { useLoopClock } from "@/components/services/shared/useLoopClock";
import { DURATION, STEP, STEPS, stepAt } from "./config";

/**
 * The job's autoplay (inspect → detect → treat → protected, 2.5 s each, then loops).
 * Writes the time into `clockRef` (read by the 3D scene in useFrame) and the step bars'
 * widths straight to the DOM — only a change of step re-renders React.
 */
export function usePestPlayer(running: boolean) {
  const clockRef = useRef({ t: 0 });
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const [step, setStep] = useState(0);

  const paint = useCallback((time: number) => {
    clockRef.current.t = time;
    const s = stepAt(time);
    bars.current.forEach((el, i) => {
      if (!el) return;
      const fill = i < s ? 1 : i > s ? 0 : Math.min(1, (time - i * STEP) / STEP);
      el.style.transform = `scaleX(${fill})`;
    });
    setStep(s); // React skips the render when unchanged
  }, []);

  const { playing, togglePlay, seek } = useLoopClock({ duration: DURATION, running, onFrame: paint });

  const jump = useCallback((i: number) => seek(i * STEP + 0.01), [seek]);
  const go = useCallback((dir: 1 | -1) => jump((step + dir + STEPS) % STEPS), [jump, step]);

  const barRef = useCallback(
    (i: number) => (el: HTMLSpanElement | null) => {
      bars.current[i] = el;
    },
    [],
  );

  return { clockRef, barRef, step, playing, togglePlay, jump, go, seek };
}
