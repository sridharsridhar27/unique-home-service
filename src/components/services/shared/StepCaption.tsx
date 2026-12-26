"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  /** zero-based step */
  n: number;
  total: number;
  title: string;
  text: string;
  /** "Step" / "Moment" … */
  label: string;
  /** key that replays the text animation when the step changes */
  anim?: string;
  /** with both, the card gets ‹ › buttons and a fixed minimum height */
  onPrev?: () => void;
  onNext?: () => void;
  prevLabel?: string;
  nextLabel?: string;
  className?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** "02 · Detect — Hidden pests are found …" — announced to screen readers when it changes */
export default function StepCaption({ n, total, title, text, label, anim, onPrev, onNext, prevLabel, nextLabel, className }: Props) {
  const nav = onPrev && onNext;
  return (
    <div
      className={cn(
        "rounded-[20px] bg-white/90 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md sm:rounded-[22px] sm:p-5",
        nav ? "flex items-stretch gap-2 p-3.5" : "animate-[hero-fade-up_0.6s_ease-out_both] p-4 motion-reduce:animate-none",
        className,
      )}
    >
      <div key={anim} aria-live="polite" aria-atomic="true" className={cn("min-w-0 flex-1", nav && "animate-[hero-fade-up_0.5s_ease-out_both] motion-reduce:animate-none")}>
        <div className="flex items-center gap-3">
          <span aria-hidden className="font-display text-[26px] font-extrabold leading-none text-sage-600 sm:text-[28px]">
            {pad(n + 1)}
          </span>
          <div aria-hidden className="h-8 w-px bg-brand-500/15" />
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft ta:tracking-normal">
              {label} {n + 1}/{total}
            </p>
            <h3 className="text-lg font-bold leading-tight text-ink ta:text-base">{title}</h3>
          </div>
        </div>
        <p className="mt-2 text-[13.5px] leading-snug text-ink-soft sm:text-[14.5px] ta:text-[12.5px] ta:leading-relaxed">{text}</p>
      </div>
      {nav && (
        <div className="flex shrink-0 flex-col justify-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            aria-label={prevLabel}
            className="grid size-10 place-items-center rounded-full bg-cream-50 text-brand-500 outline-none ring-1 ring-brand-500/15 focus-visible:ring-2 focus-visible:ring-sage-600/50 active:scale-95"
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label={nextLabel}
            className="grid size-10 place-items-center rounded-full bg-brand-500 text-cream-100 shadow-glow outline-none focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2 active:scale-95"
          >
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
