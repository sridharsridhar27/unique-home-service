"use client";

import { useCallback, useRef, useState } from "react";
import { useLoopClock } from "@/components/services/shared/useLoopClock";
import { DURATION, MOMENT_RANGE, MOMENT_START, momentAt, progressAt } from "./config";

const MOMENTS = MOMENT_RANGE.length;

/**
 * The move's autoplay (survey → pack → load → move → unpack, then loops).
 * Writes the 0→1 progress into `progRef` (read by the 3D scene in useFrame) and the step
 * bars' widths straight to the DOM — only a change of moment re-renders React.
 */
export function useMovePlayer(running: boolean) {
  const progRef = useRef({ p: 0 });
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const [moment, setMoment] = useState(0);

  const paint = useCallback((time: number) => {
    const p = progressAt(time);
    progRef.current.p = p;
    const m = momentAt(p);
    bars.current.forEach((el, i) => {
      if (!el) return;
      const [lo, hi] = MOMENT_RANGE[i];
      const fill = i < m ? 1 : i > m ? 0 : Math.min(1, Math.max(0, (p - lo) / (hi - lo)));
      el.style.transform = `scaleX(${fill})`;
    });
    setMoment(m); // React skips the render when unchanged
  }, []);

  const { playing, togglePlay, seek } = useLoopClock({ duration: DURATION, running, onFrame: paint });

  const jump = useCallback((i: number) => seek(MOMENT_START[i]), [seek]);
  const step = useCallback((dir: 1 | -1) => jump((moment + dir + MOMENTS) % MOMENTS), [jump, moment]);

  /** ref callback for step bar i */
  const barRef = useCallback(
    (i: number) => (el: HTMLSpanElement | null) => {
      bars.current[i] = el;
    },
    [],
  );

  return { progRef, barRef, moment, playing, togglePlay, jump, step, seek };
}
