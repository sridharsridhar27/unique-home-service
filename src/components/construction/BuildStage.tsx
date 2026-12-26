"use client";

import { useEffect, useState } from "react";
import { HardHat, Pause, Play, Ruler, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import ScrubHandle from "@/components/services/shared/ScrubHandle";
import StepButtons from "@/components/services/shared/StepButtons";
import StepCaption from "@/components/services/shared/StepCaption";
import type { BuildId } from "@/lib/site";
import type { useBuildPlayer } from "./useBuildPlayer";
import WorkSwitch from "./WorkSwitch";

// The 3D site runs only in the browser. One shared import starts as soon as this module
// is evaluated (in parallel with hydration), so the stage mounts the moment hydration ends.
type CanvasComponent = typeof import("./BuildCanvas").default;
const canvasPromise = typeof window !== "undefined" ? import("./BuildCanvas") : null;

type Props = {
  work: BuildId;
  onChooseWork: (id: BuildId) => void;
  stageRef: React.RefObject<HTMLDivElement | null>;
  player: ReturnType<typeof useBuildPlayer>;
  visible: boolean;
  phone: boolean;
};

/**
 * "Blueprint → Build": each trade starts as a glowing drawing and is built for real, step by step.
 * The visitor can drag the handle (or use ← →) to build it themselves.
 */
export default function BuildStage({ work, onChooseWork, stageRef, player, visible, phone }: Props) {
  const { t, lang } = useLanguage();
  const bx = t.build;
  const item = bx.items[work];
  const { step, tl, clockRef, fillRef, knobRef, barRef, handle, playing, togglePlay, jump, go } = player;
  const current = item.steps[step] ?? item.steps[0];
  const checks = "checks" in item ? item.checks : [];

  const [Canvas, setCanvas] = useState<CanvasComponent | null>(null);
  useEffect(() => {
    let mounted = true;
    canvasPromise?.then((mod) => mounted && setCanvas(() => mod.default));
    return () => {
      mounted = false;
    };
  }, []);

  const switcher = <WorkSwitch label={bx.switchLabel} work={work} labels={bx.items} onChoose={onChooseWork} />;

  return (
    <section aria-label={bx.switchLabel} className="bg-cream-50 pb-10 sm:pb-14">
      <div className="mx-auto grid max-w-7xl items-start gap-3 px-3 min-[360px]:px-4 sm:gap-4 sm:px-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-8">
        <div className="lg:hidden">{switcher}</div>

        <div
          ref={stageRef}
          className="relative aspect-[4/5] max-h-[78svh] w-full select-none overflow-hidden rounded-[26px] bg-[#0f2b23] shadow-soft ring-1 ring-brand-500/10 sm:aspect-[4/3] sm:rounded-[32px] lg:aspect-auto lg:h-[min(76vh,660px)] lg:max-h-none"
        >
          {Canvas && <Canvas key={work} id={work} clockRef={clockRef} active={visible} tall={phone} checkLabels={checks} />}

          {/* blueprint corner mark */}
          <span className="pointer-events-none absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full bg-[#0b221c]/70 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#a9ecff] ring-1 ring-[#7fe3ff]/25 backdrop-blur-md ta:tracking-normal sm:left-5 sm:top-5 sm:text-[12px]">
            <Ruler aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{item.label}</span>
          </span>

          {/* done */}
          {step === 3 && (
            <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3 sm:top-5">
              <span
                key={`${work}-${lang}`}
                className="flex animate-[hero-fade-up_0.6s_1.6s_ease-out_both] items-center gap-2.5 rounded-full bg-cream-100 py-2 pl-2 pr-5 text-[15px] font-bold text-brand-500 shadow-glow ring-4 ring-white/20 motion-reduce:animate-none ta:text-[13px] sm:text-[17px]"
              >
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-500 text-cream-100">
                  <ShieldCheck className="size-5" />
                </span>
                {item.done}
              </span>
            </div>
          )}

          {/* build handle (ARIA slider) + play / pause */}
          <div className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 sm:inset-x-5 sm:bottom-5">
            <ScrubHandle
              label={bx.handle}
              Icon={HardHat}
              tl={tl}
              fillRef={fillRef}
              knobRef={knobRef}
              handle={handle}
              step={step}
              stepLabel={bx.stepLabel}
              stepTitle={current.title}
            />
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? bx.pause : bx.play}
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
            label={bx.stepLabel}
            anim={`${work}-${step}-${lang}`}
            onPrev={() => go(-1)}
            onNext={() => go(1)}
            prevLabel={bx.prev}
            nextLabel={bx.next}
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
