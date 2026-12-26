"use client";

import { memo, useCallback, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { ChevronsLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  before: string;
  after: string;
  alt: string;
  beforeLabel: string;
  afterLabel: string;
  compareLabel: string;
  className?: string;
};

const START = 50;

/**
 * Drag (or use ← → Home End) to reveal the before photo over the after photo.
 * The split position lives in a CSS variable (--pos), so dragging never re-renders React
 * or the images; the box is measured once per drag.
 */
function BeforeAfter({ before, after, alt, beforeLabel, afterLabel, compareLabel, className }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const pos = useRef(START);
  const rect = useRef<DOMRect | null>(null);

  const set = useCallback((value: number) => {
    const v = Math.min(100, Math.max(0, value));
    pos.current = v;
    const el = box.current;
    if (!el) return;
    el.style.setProperty("--pos", `${v}%`);
    el.dataset.edge = v < 14 ? "start" : v > 86 ? "end" : "";
    handle.current?.setAttribute("aria-valuenow", String(Math.round(v)));
  }, []);

  const at = (clientX: number) => {
    const r = rect.current;
    if (r) set(((clientX - r.left) / r.width) * 100);
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    rect.current = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    at(e.clientX);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (rect.current) at(e.clientX);
  };
  const up = () => {
    rect.current = null;
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 20 : 5;
    if (e.key === "ArrowLeft") set(pos.current - step);
    else if (e.key === "ArrowRight") set(pos.current + step);
    else if (e.key === "Home") set(0);
    else if (e.key === "End") set(100);
    else return;
    e.preventDefault();
    e.stopPropagation(); // don't also flip the lightbox to the next photo
  };

  return (
    <div
      ref={box}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      style={{ "--pos": `${START}%` } as CSSProperties}
      className={cn("group/ba relative isolate cursor-ew-resize touch-pan-y select-none overflow-hidden bg-ink/5", className)}
    >
      {/* after = full photo underneath */}
      <Image src={after} alt={`${alt} — ${afterLabel}`} fill unoptimized draggable={false} className="pointer-events-none object-cover" />
      {/* before = revealed from the left */}
      <div className="absolute inset-0 [clip-path:inset(0_calc(100%-var(--pos))_0_0)]">
        <Image src={before} alt={`${alt} — ${beforeLabel}`} fill unoptimized draggable={false} className="pointer-events-none object-cover" />
      </div>

      <span
        aria-hidden
        className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur transition-opacity group-data-[edge=start]/ba:opacity-0 ta:normal-case ta:tracking-normal"
      >
        {beforeLabel}
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute right-3 top-3 rounded-full bg-sage-600/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur transition-opacity group-data-[edge=end]/ba:opacity-0 ta:normal-case ta:tracking-normal"
      >
        {afterLabel}
      </span>

      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-(--pos) w-[3px] -translate-x-1/2 bg-white shadow-[0_0_12px_rgb(0_0_0/0.25)]" />
      <div
        ref={handle}
        role="slider"
        tabIndex={0}
        aria-label={compareLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={START}
        onKeyDown={key}
        className="absolute left-(--pos) top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-brand-500 shadow-[0_8px_24px_-6px_rgb(0_0_0/0.45)] outline-none ring-4 ring-white/40 transition-transform group-hover/ba:scale-105 focus-visible:ring-sage-400 motion-reduce:transition-none"
      >
        <ChevronsLeftRight aria-hidden className="size-5" />
      </div>
    </div>
  );
}

export default memo(BeforeAfter);
