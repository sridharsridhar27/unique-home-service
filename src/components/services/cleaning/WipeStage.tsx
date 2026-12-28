"use client";

import type { CSSProperties, HTMLAttributes, RefObject } from "react";
import { Check, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import WipeLayers from "@/components/services/WipeLayers";
import type { CleaningId, SceneComponent } from "./scenes";

type Props = {
  id: CleaningId;
  Scene: SceneComponent;
  stageRef: RefObject<HTMLDivElement | null>;
  handleRef: RefObject<HTMLDivElement | null>;
  handleProps: HTMLAttributes<HTMLDivElement>;
};

const DRIPS = [0, 1, 2, 3];

/** Clean room under a dirty room, split by the squeegee; the handle drags the split */
export default function WipeStage({ id, Scene, stageRef, handleRef, handleProps }: Props) {
  const { t, lang } = useLanguage();
  const s = t.services;
  const name = t.serviceNames[id];

  return (
    <div
      ref={stageRef}
      role="group"
      aria-label={`${name} — ${s.before} / ${s.after}`}
      className="relative h-[clamp(230px,64vw,420px)] select-none overflow-hidden rounded-[20px] bg-cream-200 sm:rounded-[24px] lg:h-full short:h-full short:min-h-[260px]"
    >
      <WipeLayers
        id={id}
        Scene={Scene}
        alt={
          lang === "en"
            ? { before: `${name} in Tirupattur — before cleaning`, after: `${name} in Tirupattur — after cleaning` }
            : { before: `${name} — ${s.before}`, after: `${name} — ${s.after}` }
        }
      />

      {/* Before / After tags */}
      <span className="svc-after pointer-events-none absolute left-3 top-3 rounded-full bg-brand-500/90 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-cream-100 backdrop-blur ta:tracking-normal">
        {s.after}
      </span>
      <span className="svc-before pointer-events-none absolute right-3 top-3 rounded-full bg-black/45 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur ta:tracking-normal">
        {s.before}
      </span>

      {/* squeegee blade (follows --wipe) */}
      <div aria-hidden className="svc-squeegee pointer-events-none absolute inset-y-0 w-0">
        <div className="absolute inset-y-0 right-0 w-16 bg-linear-to-r from-transparent to-white/40" />
        <div className="absolute inset-y-[-2px] left-[-3px] w-[6px] rounded-full bg-linear-to-b from-[#2b5c4b] via-[#173d32] to-[#2b5c4b] shadow-[0_0_18px_rgb(255_255_255/0.75)]" />
        <div className="absolute inset-y-0 left-[3px] w-[3px] bg-[#8dbf9f]/80" />
        {DRIPS.map((i) => (
          <span
            key={i}
            className="svc-drip absolute left-[-1px] size-[5px] rounded-full bg-white/90"
            style={{ top: `${14 + i * 21}%`, animationDelay: `${i * 0.37}s` } as CSSProperties}
          />
        ))}
      </div>

      {/* draggable handle (ARIA slider) */}
      <div
        ref={handleRef}
        role="slider"
        tabIndex={0}
        aria-label={s.drag}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        aria-valuetext={name}
        {...handleProps}
        className="svc-handle absolute top-1/2 z-10 grid size-12 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none place-items-center rounded-full bg-cream-50 text-brand-500 shadow-[0_10px_30px_-6px_rgb(10_31_25/0.55)] outline-none ring-4 ring-white/70 transition-shadow focus-visible:ring-cream-300 active:scale-95"
      >
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
        </svg>
        <span aria-hidden className="svc-handle-ping absolute inset-0 rounded-full ring-2 ring-white/80" />
      </div>

      {/* first-time hint */}
      <span aria-hidden className="svc-hint pointer-events-none absolute bottom-3 right-3 flex max-w-[60%] items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-[11.5px] font-semibold text-white backdrop-blur">
        <span className="svc-hint-dot size-1.5 shrink-0 rounded-full bg-cream-300" />
        {s.hint}
      </span>

      {/* finished badge */}
      <span aria-hidden className="svc-badge pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-brand-500 py-1.5 pl-1.5 pr-3.5 text-[13px] font-bold text-cream-100 shadow-glow">
        <span className="grid size-6 place-items-center rounded-full bg-cream-300 text-brand-500">
          <Check className="size-3.5" />
        </span>
        {s.spotless}
        <Sparkles className="size-3.5 text-cream-300" />
      </span>
    </div>
  );
}
