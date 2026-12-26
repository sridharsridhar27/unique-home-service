"use client";

import { cn } from "@/lib/utils";

type Props = {
  titles: readonly string[];
  current: number;
  onJump: (i: number) => void;
  /** ref callback per progress bar — the clock paints the widths every frame */
  barRef: (i: number) => (el: HTMLSpanElement | null) => void;
  /** grid layout of the row, e.g. "grid-cols-5 gap-1 sm:gap-3" */
  className?: string;
  /** font sizes of the step names */
  labelClassName?: string;
};

/** A row of step buttons, each with a progress bar (jump to a step) */
export default function StepButtons({ titles, current, onJump, barRef, className, labelClassName }: Props) {
  return (
    <ol className={cn("grid", className)}>
      {titles.map((title, i) => (
        <li key={title}>
          <button
            type="button"
            onClick={() => onJump(i)}
            aria-current={i === current ? "step" : undefined}
            className={cn(
              "flex h-full w-full flex-col gap-1.5 rounded-xl px-0.5 py-2 text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sage-600/50 sm:rounded-2xl sm:px-3 sm:py-2.5 sm:text-left",
              i === current ? "bg-canvas ring-1 ring-brand-500/15" : "hover:bg-canvas/70",
            )}
          >
            <span aria-hidden className="relative h-1 overflow-hidden rounded-full bg-brand-500/12">
              <span ref={barRef(i)} className="absolute inset-0 origin-left scale-x-0 rounded-full bg-brand-500" />
            </span>
            <span className="flex items-baseline justify-center gap-1.5 sm:justify-start">
              <span aria-hidden className="hidden font-display text-[12px] font-extrabold text-sage-600 sm:inline">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className={cn("line-clamp-2 font-semibold leading-tight", labelClassName, i === current ? "text-ink" : "text-ink-soft")}>{title}</span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
