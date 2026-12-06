"use client";

import type { ComponentType } from "react";
import WipeLayers from "@/components/services/WipeLayers";
import { cn } from "@/lib/utils";

/**
 * Small auto-playing before → after preview (no scroll needed).
 * --wipe is animated purely in CSS (.svc-auto), so it costs no JavaScript.
 */
export default function MiniWipe({
  id,
  Scene,
  className,
}: {
  id: string;
  Scene: ComponentType<{ dirty?: boolean }>;
  className?: string;
}) {
  return (
    <div aria-hidden className={cn("svc-auto relative overflow-hidden", className)}>
      <WipeLayers id={id} Scene={Scene} sizes="(min-width: 1024px) 45vw, 100vw" />
      <div className="svc-squeegee pointer-events-none absolute inset-y-0 w-0">
        <div className="absolute inset-y-0 right-0 w-10 bg-linear-to-r from-transparent to-white/40" />
        <div className="absolute inset-y-0 left-[-2px] w-1 rounded-full bg-[#173d32] shadow-[0_0_12px_rgb(255_255_255/0.8)]" />
      </div>
    </div>
  );
}
