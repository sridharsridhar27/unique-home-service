"use client";

import type { ComponentType, RefObject } from "react";
import type { StepTimeline } from "./useScrubPlayer";

type Handlers = {
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp: () => void;
  onPointerCancel: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
};

type Props = {
  /** "Drag to build" / "Drag the key" */
  label: string;
  /** icon on the knob */
  Icon: ComponentType<{ className?: string }>;
  tl: StepTimeline;
  fillRef: RefObject<HTMLSpanElement | null>;
  knobRef: RefObject<HTMLSpanElement | null>;
  handle: Handlers;
  /** for screen readers: "Step 3/4 · Check" */
  step: number;
  stepLabel: string;
  stepTitle: string;
};

/**
 * The drag track on a 3D stage (an ARIA slider over the 4 steps).
 * Fill and knob positions are painted by useScrubPlayer every frame, not by React.
 */
export default function ScrubHandle({ label, Icon, tl, fillRef, knobRef, handle, step, stepLabel, stepTitle }: Props) {
  return (
    <div
      role="slider"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={4}
      aria-valuenow={step + 1}
      aria-valuetext={`${stepLabel} ${step + 1}/4 · ${stepTitle}`}
      tabIndex={0}
      onPointerDown={handle.onPointerDown}
      onPointerMove={handle.onPointerMove}
      onPointerUp={handle.onPointerUp}
      onPointerCancel={handle.onPointerCancel}
      onKeyDown={handle.onKeyDown}
      className="group relative h-11 flex-1 cursor-grab touch-none rounded-full bg-[#0b221c]/75 px-5 outline-none ring-1 ring-[#7fe3ff]/20 backdrop-blur-md focus-visible:ring-2 focus-visible:ring-[#ffb36b]/70 active:cursor-grabbing"
    >
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-5 right-5 flex items-center">
        <span className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#7fe3ff]/15">
          <span ref={fillRef} className="absolute inset-0 origin-left scale-x-0 rounded-full bg-gradient-to-r from-[#7fe3ff] via-[#ffb36b] to-cream-100" />
        </span>
        {tl.starts.slice(1).map((st) => (
          <span key={st} className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 rounded-full bg-cream-100/40" style={{ left: `${(st / tl.total) * 100}%` }} />
        ))}
        <span ref={knobRef} className="absolute left-0 top-1/2">
          <span className="grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-cream-100 text-brand-500 shadow-[0_6px_18px_rgb(0_0_0/0.35)] ring-4 ring-[#ffb36b]/35 transition-transform group-active:scale-110">
            <Icon className="size-4" />
          </span>
        </span>
      </span>
      <span aria-hidden className="pointer-events-none absolute -top-6 left-4 text-[11px] font-semibold text-cream-100/80 ta:text-[10px]">
        {label}
      </span>
    </div>
  );
}
