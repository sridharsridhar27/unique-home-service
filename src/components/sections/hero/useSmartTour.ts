"use client";

import { useCallback, useEffect, useState } from "react";
import { TOUR_HOLD, TOUR_INTRO, stopDuration } from "@/components/three/tour";
import { wrapStep } from "./tourData";

/**
 * Smart Home Tour clock.
 *  step  −1 = intro overview, then 0 … TOUR.length − 1 (loops)
 *  hold  true for TOUR_HOLD ms after the visitor picks a stop, so the tour doesn't run away
 * The clock only ticks while `running` (scene on screen, tab visible) and, for visitors who
 * prefer reduced motion, only advances when they tap.
 */
export function useSmartTour({ running, autoplay }: { running: boolean; autoplay: boolean }) {
  const [step, setStep] = useState(-1);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (!autoplay && step >= 0) return;
    const delay = step === -1 ? TOUR_INTRO : hold ? TOUR_HOLD : stopDuration(step);
    const id = window.setTimeout(() => {
      setHold(false);
      setStep((s) => wrapStep(s + 1));
    }, delay);
    return () => window.clearTimeout(id);
  }, [step, hold, running, autoplay]);

  const goTo = useCallback((index: number) => {
    setHold(true);
    setStep(wrapStep(index));
  }, []);

  return { step, hold, goTo };
}
