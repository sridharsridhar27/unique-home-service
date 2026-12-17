"use client";

import type { ComponentType, CSSProperties } from "react";
import {
  AirVent,
  Bath,
  Cctv,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  House,
  Laptop,
  Refrigerator,
  Sprout,
  Truck,
  WashingMachine,
  Waves,
  Wind,
  Wrench,
  Zap,
  type LucideProps,
  Grid2x2,
} from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { TOUR, TOUR_HOLD, stopDuration, type TourCategory } from "@/components/three/tour";
import type { ServiceId } from "@/lib/site";
import { cn } from "@/lib/utils";

export const SERVICE_ICONS: Record<ServiceId, ComponentType<LucideProps>> = {
  house: House,
  bathroom: Bath,
  garden: Sprout,
  waterTank: Droplets,
  sump: Waves,
  septic: Truck,
  glassRoof: Grid2x2,
  electrical: Zap,
  plumbing: Wrench,
  acRo: AirVent,
  washingMachine: WashingMachine,
  fridge: Refrigerator,
  gasStove: Flame,
  chimney: Wind,
  cctv: Cctv,
  laptop: Laptop,
};

const CATEGORIES: TourCategory[] = ["cleaning", "technical"];

type Props = {
  /** index into TOUR, -1 while the intro overview plays */
  step: number;
  /** true for a few seconds after the visitor taps something */
  hold: boolean;
  onGo: (index: number) => void;
};

/**
 * Overlay controls for the Smart Home Tour on the 3D scene:
 * category switch (top), service chip with progress + arrows, and dots (bottom).
 */
export default function HeroTour({ step, hold, onGo }: Props) {
  const { t } = useLanguage();
  const current = TOUR[Math.max(step, 0)];
  const category = current.category;
  const inCategory = TOUR.map((s, i) => ({ ...s, index: i })).filter((s) => s.category === category);
  const posInCategory = inCategory.findIndex((s) => s.index === Math.max(step, 0));
  const Icon = SERVICE_ICONS[current.id];
  const started = step >= 0;

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 z-10 transition-opacity duration-700",
        started ? "opacity-100" : "opacity-0"
      )}
    >
      {/* ── Category switch ── */}
      <div className="pointer-events-auto absolute left-1/2 top-1 -translate-x-1/2 lg:left-2 lg:top-3 lg:translate-x-0 short:left-2 short:top-1 short:translate-x-0">
        <div className="flex rounded-full bg-cream-50/85 p-1 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md">
          {CATEGORIES.map((c) => {
            const first = TOUR.findIndex((s) => s.category === c);
            const count = TOUR.filter((s) => s.category === c).length;
            const active = c === category;
            return (
              <button
                key={c}
                type="button"
                onClick={() => onGo(first)}
                aria-pressed={active}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-bold transition-colors min-[360px]:px-3.5 min-[360px]:text-xs sm:h-9 sm:text-[13px] ta:text-[11px] min-[360px]:ta:text-[11.5px]",
                  active ? "bg-brand-500 text-cream-100" : "text-ink-soft hover:text-ink"
                )}
              >
                {t.tour[c]}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] leading-none",
                    active ? "bg-white/15 text-cream-100" : "bg-ink/5 text-ink-soft"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Featured service chip + arrows + dots ── */}
      <div className="absolute inset-x-0 bottom-1 flex flex-col items-center gap-1.5 px-2 min-[360px]:px-3 sm:bottom-3 sm:gap-2 short:bottom-0 short:gap-0.5">
        <div className="pointer-events-auto flex items-center gap-1.5 min-[360px]:gap-2">
          <button
            type="button"
            onClick={() => onGo(step - 1)}
            aria-label={t.tour.previous}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-cream-50/85 text-ink shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md transition-transform hover:-translate-x-0.5 active:scale-95 min-[360px]:size-10"
          >
            <ChevronLeft className="size-5" />
          </button>

          <div
            aria-live="polite"
            className="relative w-[min(17.5rem,calc(100vw-7rem))] overflow-hidden rounded-2xl bg-cream-50/90 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md short:w-[min(15rem,40vw)]"
          >
            <div key={step} className="hero-chip-in flex items-center gap-2 py-1.5 pl-1.5 pr-2.5 min-[360px]:gap-2.5 min-[360px]:py-2 min-[360px]:pl-2 min-[360px]:pr-3" style={{ "--d": 0 } as CSSProperties}>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-cream-100 min-[360px]:size-9">
                <Icon className="size-[18px]" />
              </span>
              <span className="min-w-0">
                <span className="line-clamp-2 block text-[12.5px] font-bold leading-tight text-ink min-[360px]:text-[13.5px] sm:text-sm ta:text-[12px] min-[360px]:ta:text-[12.5px]">
                  {t.serviceNames[current.id]}
                </span>
                <span className="mt-0.5 block text-[11px] font-medium leading-tight text-ink-soft ta:text-[10.5px]">
                  {t.tour[category]} · {String(posInCategory + 1).padStart(2, "0")} /{" "}
                  {String(inCategory.length).padStart(2, "0")}
                </span>
              </span>
            </div>
            {/* time until the next service */}
            <span className="absolute inset-x-0 bottom-0 h-[3px] bg-brand-500/10">
              {started && (
                <span
                  key={`${step}-${hold}`}
                  className="tour-progress block h-full bg-sage-600"
                  style={{ "--dur": `${hold ? TOUR_HOLD : stopDuration(step)}ms` } as CSSProperties}
                />
              )}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onGo(step + 1)}
            aria-label={t.tour.next}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-cream-50/85 text-ink shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md transition-transform hover:translate-x-0.5 active:scale-95 min-[360px]:size-10"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>

        {/* dots for the current category */}
        <div className="pointer-events-auto flex items-center gap-1 min-[360px]:gap-1.5 short:hidden">
          {inCategory.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onGo(s.index)}
              aria-label={`${t.tour.goTo} ${t.serviceNames[s.id]}`}
              className="group flex h-6 items-center"
            >
              <span
                className={cn(
                  "block h-1.5 rounded-full transition-all duration-500",
                  s.index === step ? "w-5 bg-brand-500" : "w-1.5 bg-ink/20 group-hover:bg-ink/40"
                )}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
