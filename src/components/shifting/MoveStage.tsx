"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { ShiftId } from "@/lib/site";
import Caption from "./Caption";
import CargoSwitch from "./CargoSwitch";
import { TALL, WIDE } from "./config";
import MomentSteps from "./MomentSteps";
import type { useMovePlayer } from "./useMovePlayer";

// The 3D world runs only in the browser. One shared import starts as soon as this module
// is evaluated (in parallel with hydration), so the stage mounts the moment hydration ends.
type CanvasComponent = typeof import("./MoveCanvas").default;
const canvasPromise = typeof window !== "undefined" ? import("./MoveCanvas") : null;

const SWIPE_MIN = 45;

type Props = {
  cargo: ShiftId;
  onChooseCargo: (id: ShiftId) => void;
  stageRef: React.RefObject<HTMLDivElement | null>;
  player: ReturnType<typeof useMovePlayer>;
  visible: boolean;
};

/**
 * The miniature 3D world that plays the whole move, with the cargo switch, play / pause,
 * caption (‹ › on phones, swipe too) and the five step buttons.
 */
export default function MoveStage({ cargo, onChooseCargo, stageRef, player, visible }: Props) {
  const { t, lang } = useLanguage();
  const sx = t.shift;
  const m = sx.moments[player.moment];
  const phone = useMediaQuery("(max-width: 767px)"); // phones get the tall (top-to-bottom) world
  const layout = phone ? TALL : WIDE;

  const [Canvas, setCanvas] = useState<CanvasComponent | null>(null);
  useEffect(() => {
    let mounted = true;
    canvasPromise?.then((mod) => mounted && setCanvas(() => mod.default));
    return () => {
      mounted = false;
    };
  }, []);

  // phones: swipe left / right on the world to change step (vertical scrolling still works)
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > SWIPE_MIN && Math.abs(dx) > Math.abs(dy) * 1.3) player.step(dx < 0 ? 1 : -1);
  };

  return (
    <section aria-label={sx.switchLabel} className="bg-cream-50 pb-10 sm:pb-14">
      <div className="mx-auto max-w-7xl px-3 min-[360px]:px-4 sm:px-8">
        {/* cargo switch (phones: full width above the stage, so it never covers the scene) */}
        <div className="mb-3 sm:hidden">
          <CargoSwitch label={sx.switchLabel} cargo={cargo} labels={sx.items} onChoose={onChooseCargo} full />
        </div>

        <div
          ref={stageRef}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className="relative aspect-[3/4] max-h-[76svh] w-full touch-pan-y overflow-hidden rounded-[26px] bg-[radial-gradient(ellipse_at_50%_35%,#fbf9f4,#efe9da_72%)] shadow-soft ring-1 ring-brand-500/10 sm:aspect-[4/3] sm:rounded-[32px] lg:aspect-auto lg:h-[min(72vh,620px)] lg:max-h-none"
        >
          <div aria-hidden className="absolute inset-0">
            {Canvas && (
              <Canvas key={layout.tall ? "tall" : "wide"} progRef={player.progRef} cargo={cargo} active={visible} layout={layout} tags={sx.tags} />
            )}
          </div>

          {/* cargo switch (tablet / desktop: on the stage) */}
          <div className="absolute inset-x-0 top-5 hidden justify-center px-3 sm:flex">
            <CargoSwitch label={sx.switchLabel} cargo={cargo} labels={sx.items} onChoose={onChooseCargo} />
          </div>

          {/* play / pause */}
          <button
            type="button"
            onClick={player.togglePlay}
            aria-label={player.playing ? sx.pause : sx.play}
            className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-full bg-white/85 text-brand-500 shadow-soft outline-none ring-1 ring-brand-500/10 backdrop-blur-md transition hover:bg-white focus-visible:ring-2 focus-visible:ring-sage-600/50 sm:bottom-5 sm:right-5 sm:size-11"
          >
            {player.playing ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
          </button>

          {/* caption (tablet / desktop) */}
          <div className="absolute bottom-5 left-5 hidden w-[380px] max-w-[calc(100%-6rem)] sm:block">
            <Caption key={`${player.moment}-${lang}`} n={player.moment} title={m.title} text={m.text} label={sx.momentLabel} />
          </div>
        </div>

        {/* caption (phones) — fixed height so the step row below never jumps */}
        <div className="mt-3 sm:hidden">
          <Caption
            n={player.moment}
            title={m.title}
            text={m.text}
            label={sx.momentLabel}
            anim={`${player.moment}-${lang}`}
            onPrev={() => player.step(-1)}
            onNext={() => player.step(1)}
            prevLabel={sx.prev}
            nextLabel={sx.next}
          />
        </div>

        <MomentSteps moment={player.moment} onJump={player.jump} barRef={player.barRef} />
      </div>
    </section>
  );
}
