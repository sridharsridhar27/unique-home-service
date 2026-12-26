"use client";

import { memo } from "react";
import { SHIFT_ICON } from "@/components/services/icons";
import { SHIFT_IDS, type ShiftId } from "@/lib/site";
import { cn } from "@/lib/utils";

type Props = {
  label: string;
  cargo: ShiftId;
  labels: Record<ShiftId, { label: string }>;
  onChoose: (id: ShiftId) => void;
  /** phones: stretch to the full width, three equal buttons */
  full?: boolean;
};

/** House · Appliances · Goods — a toggle group (one pressed at a time) */
function CargoSwitch({ label, cargo, labels, onChoose, full }: Props) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("gap-1 rounded-2xl bg-white/85 p-1 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md", full ? "grid w-full grid-cols-3" : "flex")}
    >
      {SHIFT_IDS.map((id) => {
        const Icon = SHIFT_ICON[id];
        const on = id === cargo;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => onChoose(id)}
            className={cn(
              "flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-xl px-1.5 text-[13px] font-bold outline-none transition-all focus-visible:ring-2 focus-visible:ring-sage-600/50 sm:h-11 sm:gap-2 sm:px-4 sm:text-sm ta:text-[11.5px] ta:max-[400px]:text-[10.5px] ta:max-[359px]:text-[9.5px] ta:sm:text-[13px]",
              on ? "bg-brand-500 text-cream-100 shadow-glow" : "text-ink hover:bg-cream-200/70 active:scale-[0.97]",
            )}
          >
            <Icon aria-hidden className="size-4 shrink-0 max-[359px]:hidden ta:max-[400px]:hidden" />
            <span className="truncate">{labels[id].label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default memo(CargoSwitch);
