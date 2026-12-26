"use client";

import type { ComponentType } from "react";

type IconType = ComponentType<{ className?: string }>;
import { cn } from "@/lib/utils";

type Props<T extends string> = {
  label: string;
  ids: readonly T[];
  value: T;
  labels: Record<T, { label: string }>;
  icons: Record<T, IconType>;
  onChoose: (id: T) => void;
};

/**
 * "Which one?" toggle group above / beside a 3D stage, 3 per row (an odd last one spans the row).
 * Small phones: the icon hides and two-word names wrap; Tamil drops the icon where space is tight.
 */
export default function ChoiceSwitch<T extends string>({ label, ids, value, labels, icons, onChoose }: Props<T>) {
  return (
    <div>
      <p aria-hidden className="mb-2 hidden text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal lg:block">
        {label}
      </p>
      <div role="group" aria-label={label} className="grid grid-cols-3 gap-1 rounded-2xl bg-white/85 p-1 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md">
        {ids.map((id) => {
          const Icon: IconType = icons[id];
          const on = id === value;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => onChoose(id)}
              className={cn(
                "flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-1 text-[12.5px] font-bold outline-none transition-all last:odd:col-span-3 focus-visible:ring-2 focus-visible:ring-sage-600/50 sm:h-12 sm:gap-2 sm:text-sm ta:text-[10.5px] ta:sm:text-[12.5px]",
                on ? "bg-brand-500 text-cream-100 shadow-glow" : "text-ink hover:bg-cream-200/70 active:scale-[0.97]",
              )}
            >
              <span aria-hidden className="contents">
                <Icon className="size-4 shrink-0 max-[359px]:hidden ta:max-[400px]:hidden lg:max-xl:ta:hidden" />
              </span>
              <span className="truncate max-[399px]:line-clamp-2 max-[399px]:whitespace-normal max-[399px]:text-center max-[399px]:leading-tight">
                {labels[id].label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
