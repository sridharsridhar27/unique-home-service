"use client";

import { useEffect, useState } from "react";
import { PartyPopper, Pause, Play, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import ChoiceSwitch from "@/components/services/shared/ChoiceSwitch";
import ScrubHandle from "@/components/services/shared/ScrubHandle";
import StepButtons from "@/components/services/shared/StepButtons";
import StepCaption from "@/components/services/shared/StepCaption";
import type { useScrubPlayer } from "@/components/services/shared/useScrubPlayer";
import { EVENT_ICON, EVENT_PART_ICON } from "@/components/services/icons";
import { EVENT_IDS, type EventId } from "@/lib/site";
import { cn } from "@/lib/utils";
import { PARTS } from "./parts";

// The 3D hall runs only in the browser. One shared import starts as soon as this module
// is evaluated (in parallel with hydration), so the stage mounts the moment hydration ends.
type CanvasComponent = typeof import("./EventCanvas").default;
const canvasPromise = typeof window !== "undefined" ? import("./EventCanvas") : null;

const VIEWFINDER = [
  "left-0 top-0 border-l-2 border-t-2",
  "right-0 top-0 border-r-2 border-t-2",
  "bottom-14 left-0 border-b-2 border-l-2 sm:bottom-16",
  "bottom-14 right-0 border-b-2 border-r-2 sm:bottom-16",
];

type Props = {
  occasion: EventId;
  onChooseOccasion: (id: EventId) => void;
  stageRef: React.RefObject<HTMLDivElement | null>;
  player: ReturnType<typeof useScrubPlayer>;
  visible: boolean;
  phone: boolean;
};

/**
 * "Empty Hall → Celebration": one function hall is planned, decorated, served and captured.
 * The occasion switch changes the décor; the handle lets the visitor play the story by hand.
 */
export default function EventStage({ occasion, onChooseOccasion, stageRef, player, visible, phone }: Props) {
  const { t, lang } = useLanguage();
  const ex = t.event;
  const item = ex.items[occasion];
  const { step, tl, clockRef, fillRef, knobRef, barRef, handle, playing, togglePlay, jump, go } = player;
  const current = item.steps[step] ?? item.steps[0];
  const part = PARTS[step] ?? PARTS[0];
  const PartIcon = EVENT_PART_ICON[part];

  const [Canvas, setCanvas] = useState<CanvasComponent | null>(null);
  useEffect(() => {
    let mounted = true;
    canvasPromise?.then((mod) => mounted && setCanvas(() => mod.default));
    return () => {
      mounted = false;
    };
  }, []);

  const switcher = (
    <ChoiceSwitch label={ex.switchLabel} ids={EVENT_IDS} value={occasion} labels={ex.items} icons={EVENT_ICON} onChoose={onChooseOccasion} />
  );

  return (
    <section aria-label={ex.switchLabel} className="bg-cream-50 pb-10 sm:pb-14">
      <div className="mx-auto grid max-w-7xl items-start gap-3 px-3 min-[360px]:px-4 sm:gap-4 sm:px-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-8">
        <div className="lg:hidden">{switcher}</div>

        <div
          ref={stageRef}
          className="relative aspect-[4/5] max-h-[78svh] w-full select-none overflow-hidden rounded-[26px] bg-[#0f2b23] shadow-soft ring-1 ring-brand-500/10 sm:aspect-[4/3] sm:rounded-[32px] lg:aspect-auto lg:h-[min(76vh,660px)] lg:max-h-none"
        >
          {Canvas && (
            <Canvas key={occasion} occasion={occasion} clockRef={clockRef} active={visible} tall={phone} labels={[...ex.planTags, ...ex.serveTags]} />
          )}

          {/* "Capture": a camera viewfinder over the drone shot */}
          {step === 3 && (
            <div aria-hidden className="pointer-events-none absolute inset-4 animate-[hero-fade-up_0.4s_ease-out_both] motion-reduce:animate-none sm:inset-7">
              {VIEWFINDER.map((c) => (
                <span key={c} className={cn("absolute size-7 border-white/85 sm:size-9", c)} />
              ))}
              <span className="absolute right-3 top-3 flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-white sm:right-4 sm:top-4 sm:text-[12px]">
                <span className="size-2 rounded-full bg-[#ff4d4d] motion-safe:animate-pulse" />
                {ex.rec}
              </span>
            </div>
          )}

          {/* the service this step stands for */}
          <span className="pointer-events-none absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full bg-[#0b221c]/70 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-cream-100 ring-1 ring-cream-100/20 backdrop-blur-md ta:tracking-normal sm:left-5 sm:top-5 sm:text-[12px]">
            <PartIcon aria-hidden className="size-3.5 shrink-0 text-cream-300" />
            <span className="truncate">{ex.services[part].title}</span>
          </span>

          {/* celebration */}
          {step === 3 && (
            <div className="pointer-events-none absolute inset-x-0 top-14 flex justify-center px-3 sm:top-5">
              <span
                key={`${occasion}-${lang}`}
                className="flex animate-[hero-fade-up_0.6s_1.6s_ease-out_both] items-center gap-2.5 rounded-full bg-cream-100 py-2 pl-2 pr-5 text-[15px] font-bold text-brand-500 shadow-glow ring-4 ring-white/20 motion-reduce:animate-none ta:text-[13px] sm:text-[17px]"
              >
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-500 text-cream-100">
                  <PartyPopper className="size-5" />
                </span>
                {item.done}
              </span>
            </div>
          )}

          {/* handle + play / pause */}
          <div className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 sm:inset-x-5 sm:bottom-5">
            <ScrubHandle
              label={ex.handle}
              Icon={Sparkles}
              tl={tl}
              fillRef={fillRef}
              knobRef={knobRef}
              handle={handle}
              step={step}
              stepLabel={ex.stepLabel}
              stepTitle={current.title}
            />
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? ex.pause : ex.play}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-cream-100/90 text-brand-500 shadow-soft outline-none backdrop-blur-md transition hover:bg-white focus-visible:ring-2 focus-visible:ring-[#ffb36b]/70"
            >
              {playing ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
            </button>
          </div>
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-5 lg:self-center">
          <div className="hidden lg:block">{switcher}</div>

          <StepCaption
            n={step}
            total={4}
            title={current.title}
            text={current.text}
            label={ex.stepLabel}
            anim={`${occasion}-${step}-${lang}`}
            onPrev={() => go(-1)}
            onNext={() => go(1)}
            prevLabel={ex.prev}
            nextLabel={ex.next}
            className="min-h-[112px] ta:min-h-[132px]"
          />

          <StepButtons
            titles={item.steps.map((s) => s.title)}
            current={step}
            onJump={jump}
            barRef={barRef}
            className="grid-cols-4 gap-1 sm:gap-3 lg:grid-cols-2 lg:gap-2"
            labelClassName="text-[11.5px] sm:text-[13.5px] ta:text-[9.5px] max-[359px]:ta:text-[8.5px] ta:[overflow-wrap:anywhere] ta:sm:text-[12.5px]"
          />
        </div>
      </div>
    </section>
  );
}
