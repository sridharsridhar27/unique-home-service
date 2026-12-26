"use client";

import { useRef } from "react";
import { usePauseOffscreen } from "@/hooks/usePauseOffscreen";
import { cn } from "@/lib/utils";

/** "Open now" (green, pulsing dot) / "Closed now" (amber) pill. The pulse stops while off-screen. */
export default function OpenBadge({ open, openLabel, closedLabel }: { open: boolean; openLabel: string; closedLabel: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  usePauseOffscreen(ref);
  return (
    <span
      ref={ref}
      className={cn(
        "flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
        open ? "bg-[#dcf5e4] text-[#1c7a43]" : "bg-amber-100 text-amber-800"
      )}
    >
      <span aria-hidden className="relative flex size-1.5">
        {open && <span className="absolute inset-0 animate-ping rounded-full bg-[#22a95a] opacity-70 motion-reduce:animate-none" />}
        <span className={cn("relative size-1.5 rounded-full", open ? "bg-[#22a95a]" : "bg-amber-500")} />
      </span>
      {open ? openLabel : closedLabel}
    </span>
  );
}
