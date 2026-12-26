"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { TOUR } from "@/components/three/tour";
import { useInView } from "@/hooks/useInView";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import HeroTour from "./HeroTour";
import { useSmartTour } from "./useSmartTour";

// The 3D scene runs only in the browser. One shared import starts as soon as this module
// is evaluated (in parallel with hydration), so the scene mounts the moment hydration ends.
type SceneComponent = typeof import("@/components/three/HeroScene").default;
const scenePromise = typeof window !== "undefined" ? import("@/components/three/HeroScene") : null;

const SWIPE_MIN = 45; // px of horizontal travel that counts as a swipe

/**
 * The 3D home + Smart Home Tour. Owns all tour state, so the tour ticking every 2 s
 * re-renders only this stage — never the hero copy around it.
 */
export default function HeroStage({ progress }: { progress: RefObject<number> }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const visible = useInView(stageRef, "120px");
  const reduced = useReducedMotion();

  const [Scene, setScene] = useState<SceneComponent | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const onReady = useCallback(() => setSceneReady(true), []);

  useEffect(() => {
    let mounted = true;
    scenePromise?.then((m) => mounted && setScene(() => m.default));
    return () => {
      mounted = false;
    };
  }, []);

  // the tour clock starts once the 3D home is on screen
  const { step, hold, goTo } = useSmartTour({ running: visible && sceneReady, autoplay: !reduced });

  // swipe left / right on the scene = next / previous stop
  const touchX = useRef<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > SWIPE_MIN) goTo(step + (dx < 0 ? 1 : -1));
  };

  return (
    <div
      ref={stageRef}
      className="hero-scene relative -mx-4 my-1 h-[clamp(300px,46svh,460px)] touch-pan-y [--d:0] [grid-area:scene] min-[360px]:-mx-5 sm:mx-0 sm:h-[clamp(380px,48svh,520px)] lg:my-0 lg:h-[min(640px,72svh)] lg:self-center short:mx-0 short:my-0 short:h-[78svh] short:min-h-[260px] short:self-center"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <ScenePoster hidden={sceneReady} />
      {Scene && (
        <Scene progress={progress} active={visible} stopId={step >= 0 ? TOUR[step].id : null} onReady={onReady} />
      )}
      <HeroTour step={step} hold={hold} onGo={goTo} />
    </div>
  );
}

/** Instant placeholder shown until the 3D home has painted its first frame */
function ScenePoster({ hidden }: { hidden: boolean }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-500",
        hidden && "opacity-0",
      )}
    >
      <div className="relative h-[46%] w-[64%] max-w-[440px]">
        <div className="absolute inset-0 rounded-[50%] bg-[radial-gradient(closest-side,rgb(62_122_92/0.24),rgb(141_191_159/0.12)_62%,transparent)] motion-safe:animate-pulse" />
        <div className="absolute inset-x-[18%] bottom-[8%] h-[16%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(23_61_50/0.16),transparent)]" />
      </div>
    </div>
  );
}
