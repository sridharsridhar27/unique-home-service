"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, ScanSearch, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import StepButtons from "@/components/services/shared/StepButtons";
import StepCaption from "@/components/services/shared/StepCaption";
import type { PestId } from "@/lib/site";
import { cn } from "@/lib/utils";
import { FOUND, STEPS } from "./config";
import PestSwitch from "./PestSwitch";
import type { usePestPlayer } from "./usePestPlayer";

// The 3D room runs only in the browser. One shared import starts as soon as this module
// is evaluated (in parallel with hydration), so the stage mounts the moment hydration ends.
type CanvasComponent = typeof import("./LensCanvas").default;
const canvasPromise = typeof window !== "undefined" ? import("./LensCanvas") : null;

type Props = {
  pest: PestId;
  onChoosePest: (id: PestId) => void;
  stageRef: React.RefObject<HTMLDivElement | null>;
  player: ReturnType<typeof usePestPlayer>;
  visible: boolean;
  phone: boolean;
};

/**
 * "The Inspection Lens": a small 3D room plays the job by itself; the UV lens shows what the
 * eye can't see and visitors can steer it (mouse hover, or a finger drag on phones).
 * Desktop: stage left, switch + caption + steps right. Phones: everything stacked.
 */
export default function PestStage({ pest, onChoosePest, stageRef, player, visible, phone }: Props) {
  const { t, lang } = useLanguage();
  const px = t.pest;
  const item = px.items[pest];
  const { step } = player;

  const [Canvas, setCanvas] = useState<CanvasComponent | null>(null);
  useEffect(() => {
    let mounted = true;
    canvasPromise?.then((mod) => mounted && setCanvas(() => mod.default));
    return () => {
      mounted = false;
    };
  }, []);

  /* ── lens steering: the stage is measured once per hover / touch, not on every move ── */
  const lensRef = useRef({ x: 0.5, y: 0.5, manualUntil: 0 });
  const rect = useRef<DOMRect | null>(null);
  useEffect(() => {
    const reset = () => (rect.current = null); // page scrolled → measure again on the next move
    window.addEventListener("scroll", reset, { passive: true });
    return () => window.removeEventListener("scroll", reset);
  }, []);
  const steer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "touch" && e.buttons === 0) return;
    const r = (rect.current ??= e.currentTarget.getBoundingClientRect());
    lensRef.current.x = (e.clientX - r.left) / r.width;
    lensRef.current.y = (e.clientY - r.top) / r.height;
    lensRef.current.manualUntil = performance.now() + (e.pointerType === "mouse" ? 1800 : 2600);
  };
  const release = (e: React.PointerEvent<HTMLDivElement>) => {
    rect.current = null;
    if (e.pointerType === "mouse") lensRef.current.manualUntil = performance.now() + 400;
  };

  // snake rescue has its own step names (Locate · Rescue · Release) and end badge
  const steps = "steps" in item ? item.steps : px.steps;
  const doneLabel = "done" in item ? item.done : px.protected;
  const current = steps[step] ?? steps[0]; // a scene with fewer steps never shows an empty caption
  const found = FOUND[pest] ? `${FOUND[pest]} ${item.pests}` : item.pests;
  const chipText = step === 1 ? `${found} ${px.found}` : step === 2 ? item.treat : null;

  const switcher = <PestSwitch label={px.switchLabel} pest={pest} labels={px.items} onChoose={onChoosePest} />;

  return (
    <section aria-label={px.switchLabel} className="bg-cream-50 pb-10 sm:pb-14">
      <div className="mx-auto grid max-w-7xl items-start gap-3 px-3 min-[360px]:px-4 sm:gap-4 sm:px-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-8">
        {/* pest switch (phones / tablets: above the stage) */}
        <div className="lg:hidden">{switcher}</div>

        <div
          ref={stageRef}
          onPointerEnter={release}
          onPointerMove={steer}
          onPointerDown={steer}
          onPointerLeave={release}
          className="relative aspect-[4/5] max-h-[78svh] w-full touch-pan-y select-none overflow-hidden rounded-[26px] bg-[#efe7d6] shadow-soft ring-1 ring-brand-500/10 sm:aspect-[4/3] sm:rounded-[32px] lg:aspect-auto lg:h-[min(76vh,660px)] lg:max-h-none"
        >
          {Canvas && (
            <Canvas key={pest} pest={pest} clockRef={player.clockRef} lensRef={lensRef} active={visible} tall={phone} lensLabel={px.lens} />
          )}

          {/* found / treated chip */}
          <div className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)] sm:left-5 sm:top-5">
            {chipText && (
              <span
                key={`${step}-${lang}`}
                className="flex animate-[hero-fade-up_0.5s_ease-out_both] items-center gap-2 rounded-full bg-white/90 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-bold text-ink shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md motion-reduce:animate-none ta:text-[11px] sm:text-[13.5px]"
              >
                <span aria-hidden className={cn("grid size-7 shrink-0 place-items-center rounded-full", step === 1 ? "bg-[#f2b84b] text-[#3a2600]" : "bg-[#1d1238] text-[#e7deff]")}>
                  <ScanSearch className="size-3.5" />
                </span>
                <span className="min-w-0">{chipText}</span>
              </span>
            )}
          </div>

          {/* protected */}
          {step === STEPS - 1 && (
            <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3 sm:top-5">
              <span
                key={lang}
                className="flex animate-[hero-fade-up_0.6s_0.6s_ease-out_both] items-center gap-2.5 rounded-full bg-brand-500 py-2 pl-2 pr-5 text-[15px] font-bold text-cream-100 shadow-glow ring-4 ring-white/60 motion-reduce:animate-none ta:text-[13px] sm:text-[17px]"
              >
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-400 text-brand-500">
                  <ShieldCheck className="size-5" />
                </span>
                {doneLabel}
              </span>
            </div>
          )}

          {/* hint */}
          <span className="pointer-events-none absolute bottom-3.5 left-3 max-w-[calc(100%-5rem)] rounded-full bg-[#1d1238]/70 px-3 py-1.5 text-[11px] font-semibold text-[#e7deff] backdrop-blur-md ta:text-[10px] sm:bottom-5 sm:left-5 sm:text-[12px]">
            {px.hint}
          </span>

          <button
            type="button"
            onClick={player.togglePlay}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={player.playing ? px.pause : px.play}
            className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-full bg-white/85 text-brand-500 shadow-soft outline-none ring-1 ring-brand-500/10 backdrop-blur-md transition hover:bg-white focus-visible:ring-2 focus-visible:ring-sage-600/50 sm:bottom-5 sm:right-5 sm:size-11"
          >
            {player.playing ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
          </button>
        </div>

        {/* phones: caption + steps follow the stage · desktop: one column on the right */}
        <div className="contents lg:flex lg:flex-col lg:gap-5 lg:self-center">
          <div className="hidden lg:block">{switcher}</div>

          <StepCaption
            n={step}
            total={STEPS}
            title={current.title}
            text={current.text}
            label={px.stepLabel}
            anim={`${step}-${lang}`}
            onPrev={() => player.go(-1)}
            onNext={() => player.go(1)}
            prevLabel={px.prev}
            nextLabel={px.next}
            className="min-h-[112px] ta:min-h-[132px]"
          />

          <StepButtons
            titles={steps.map((s) => s.title)}
            current={step}
            onJump={player.jump}
            barRef={player.barRef}
            className="grid-cols-4 gap-1 sm:gap-3 lg:grid-cols-2 lg:gap-2"
            labelClassName="text-[11.5px] sm:text-[13.5px] ta:text-[9.5px] ta:sm:text-[12.5px]"
          />
        </div>
      </div>
    </section>
  );
}
