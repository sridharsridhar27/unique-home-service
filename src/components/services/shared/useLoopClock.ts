"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type Options = {
  /** loop length in seconds */
  duration: number;
  /** the stage is on screen and the tab is visible — the loop only runs then */
  running: boolean;
  /** called every frame (and on every seek) with the current time; paint the DOM / scene refs here */
  onFrame: (time: number) => void;
  /** optional: return false to hold the clock for a moment (e.g. while the visitor drags a handle) */
  canAdvance?: (now: number) => boolean;
};

/**
 * Autoplay clock shared by the 3D "story" stages (Shifting, Pest control).
 *  • One requestAnimationFrame loop, only while `running`; loops at `duration`.
 *  • Reduced motion starts paused; once the visitor presses play / pause, their choice wins.
 *  • `seek(t)` jumps and repaints immediately, even while paused.
 * Nothing here causes a React render except play / pause.
 */
export function useLoopClock({ duration, running, onFrame, canAdvance }: Options) {
  const timeRef = useRef(0);
  const frameCb = useRef(onFrame);
  const advanceCb = useRef(canAdvance);
  useEffect(() => {
    frameCb.current = onFrame;
    advanceCb.current = canAdvance;
  }, [onFrame, canAdvance]);

  const reduced = useReducedMotion();
  const [userPlaying, setUserPlaying] = useState<boolean | null>(null);
  const playing = userPlaying ?? !reduced;
  const playingRef = useRef(playing);
  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (playingRef.current && (advanceCb.current?.(now) ?? true)) {
        timeRef.current += dt;
        if (timeRef.current >= duration) timeRef.current = 0;
      }
      frameCb.current(timeRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, duration]);

  const seek = useCallback((time = 0) => {
    timeRef.current = time;
    frameCb.current(time);
  }, []);

  const togglePlay = useCallback(() => setUserPlaying(!playing), [playing]);

  return { playing, togglePlay, seek };
}
