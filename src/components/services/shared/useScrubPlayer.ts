"use client";

import { useCallback, useRef, useState } from "react";
import { useLoopClock } from "./useLoopClock";

/** A 4-step story whose steps can have different lengths (seconds) */
export type StepTimeline = {
  starts: readonly number[];
  durations: readonly number[];
  total: number;
  stepAt: (t: number) => number;
};

const STEPS = 4;
const RESUME_AFTER = 1500; // ms after a drag before autoplay continues

/**
 * Autoplay for a 4-step 3D story + a drag handle to play it by hand (Construction, Rental).
 * Writes the time into `clockRef` (read by the 3D scene in useFrame), the step bars and the
 * handle position straight to the DOM — only a change of step re-renders React.
 * Autoplay holds while the handle is dragged and for a moment after.
 */
export function useScrubPlayer(tl: StepTimeline, running: boolean) {
  const clockRef = useRef({ t: 0 });
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const fillRef = useRef<HTMLSpanElement>(null);
  const knobRef = useRef<HTMLSpanElement>(null);
  const drag = useRef({ on: false, resumeAt: 0, rect: null as DOMRect | null });
  const [step, setStep] = useState(0);

  const paint = useCallback(
    (time: number) => {
      clockRef.current.t = time;
      const s = tl.stepAt(time);
      bars.current.forEach((el, i) => {
        if (!el) return;
        const f = i < s ? 1 : i > s ? 0 : Math.min(1, (time - tl.starts[i]) / tl.durations[i]);
        el.style.transform = `scaleX(${f})`;
      });
      const p = Math.min(1, time / tl.total);
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${p})`;
      if (knobRef.current) knobRef.current.style.left = `${p * 100}%`;
      setStep(s); // React skips the render when unchanged
    },
    [tl],
  );

  const canAdvance = useCallback((now: number) => !drag.current.on && now > drag.current.resumeAt, []);
  const { playing, togglePlay, seek } = useLoopClock({ duration: tl.total, running, onFrame: paint, canAdvance });

  const jump = useCallback((i: number) => seek(tl.starts[i] + 0.01), [seek, tl]);
  const go = useCallback((dir: 1 | -1) => jump((step + dir + STEPS) % STEPS), [jump, step]);

  const barRef = useCallback(
    (i: number) => (el: HTMLSpanElement | null) => {
      bars.current[i] = el;
    },
    [],
  );

  /* ── the build handle: drag along the track to build (or un-build) the work ── */
  const scrubTo = useCallback(
    (clientX: number) => {
      const r = drag.current.rect;
      if (!r) return;
      const p = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      seek(p * tl.total * 0.999);
    },
    [seek, tl],
  );
  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { on: true, resumeAt: 0, rect: e.currentTarget.getBoundingClientRect() }; // measured once per drag
      scrubTo(e.clientX);
    },
    [scrubTo],
  );
  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (drag.current.on) scrubTo(e.clientX);
    },
    [scrubTo],
  );
  const onPointerUp = useCallback(() => {
    drag.current = { on: false, resumeAt: performance.now() + RESUME_AFTER, rect: null };
  }, []);
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowRight" || e.key === "ArrowUp") go(1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") go(-1);
      else if (e.key === "Home") jump(0);
      else if (e.key === "End") jump(STEPS - 1);
      else return;
      e.preventDefault();
    },
    [go, jump],
  );

  const handle = { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onKeyDown };

  return { tl, clockRef, barRef, fillRef, knobRef, handle, step, playing, togglePlay, jump, go, seek };
}
